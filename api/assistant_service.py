"""Browser/API assistant service for XION.

Reuses the existing Brain, Router, memory database and conversation manager.
The API maintains independent conversational context for each session.
"""

import re
from threading import RLock

from agent.brain import (
    understand_command,
    answer_from_history,
    answer_conversation,
)
from agent.router import process_intent

from memory.database import (
    get_memory,
    save_memory,
    normalize_memory_key,
)

from memory.conversation_manager import (
    create_session,
    get_recent_messages,
    save_message,
)


# API contexts are independent of the existing voice runtime context.
_session_contexts = {}
_context_lock = RLock()


EXIT_COMMANDS = {
    "goodbye", "bye", "exit", "quit", "stop",
    "goodbye xion", "bye xion", "exit xion",
    "quit xion", "stop xion",
}

CANCEL_COMMANDS = {
    "cancel", "cancel that", "never mind", "nevermind",
    "forget it", "don't do that", "do not do that",
}

CONFIRM_COMMANDS = {
    "yes", "yes please", "yeah", "yep", "yup", "sure",
    "correct", "confirm", "confirm it", "yes confirm it",
    "update", "update it", "ok update", "okay update",
    "do it", "yes do it", "save it", "go ahead",
    "alright", "all right", "okay", "ok",
}

REJECT_COMMANDS = {
    "no", "no thanks", "nope", "nah", "no don't update",
    "do not update", "keep existing", "keep the old one",
    "keep it", "leave it", "cancel",
}

TASK_INTENTS = {
    "ADD_TASK",
    "COMPLETE_TASK",
    "DELETE_TASK",
}


def normalize_command(query):
    if not isinstance(query, str):
        return ""

    query = query.lower().strip()
    query = query.replace("’", "'")
    query = re.sub(r"[.!?,]+$", "", query)
    query = re.sub(r"\s+", " ", query)

    return query


def is_incomplete_memory_command(query):
    normalized = normalize_command(query)

    starters = (
        "remember ",
        "remember that ",
        "save ",
        "save that ",
        "store ",
        "store that ",
        "note ",
        "note that ",
    )

    endings = (" is", " as", " to", " =")

    return (
        normalized.startswith(starters)
        and normalized.endswith(endings)
    )


def _new_context():
    return {
        "last_intent": None,
        "last_parameters": {},
        "last_response": None,
        "pending_action": None,
        "pending_parameters": {},
    }


def _get_context(session_id):
    with _context_lock:
        if session_id not in _session_contexts:
            _session_contexts[session_id] = _new_context()

        context = _session_contexts[session_id]

        return {
            **context,
            "last_parameters": context["last_parameters"].copy(),
            "pending_parameters": context["pending_parameters"].copy(),
        }


def _update_context(session_id, intent, parameters, response):
    with _context_lock:
        context = _session_contexts.setdefault(
            session_id,
            _new_context(),
        )

        context["last_intent"] = intent
        context["last_parameters"] = (
            parameters.copy() if isinstance(parameters, dict) else {}
        )
        context["last_response"] = str(response)


def _set_pending_action(session_id, action, parameters=None):
    with _context_lock:
        context = _session_contexts.setdefault(
            session_id,
            _new_context(),
        )

        context["pending_action"] = action
        context["pending_parameters"] = (
            parameters.copy() if isinstance(parameters, dict) else {}
        )


def _clear_pending_action(session_id):
    with _context_lock:
        context = _session_contexts.setdefault(
            session_id,
            _new_context(),
        )

        context["pending_action"] = None
        context["pending_parameters"] = {}


def _save_response(session_id, response, intent, parameters=None):
    response = str(response)

    _update_context(
        session_id,
        intent,
        parameters or {},
        response,
    )

    save_message(session_id, "assistant", response)

    return response


def _handle_memory_confirmation(session_id, query):
    context = _get_context(session_id)

    if context["pending_action"] != "UPDATE_MEMORY":
        return None

    normalized = normalize_command(query)
    pending = context["pending_parameters"]

    key = pending.get("key", "")
    value = pending.get("value", "")
    old_value = pending.get("old_value", "")

    if normalized in CONFIRM_COMMANDS:
        save_memory(key, value)
        _clear_pending_action(session_id)

        return f"Done. I updated your memory. {key} is now {value}."

    if normalized in REJECT_COMMANDS:
        _clear_pending_action(session_id)

        return (
            f"Okay. I kept the existing memory. "
            f"{key} remains {old_value}."
        )

    return None


def process_message(message, session_id=None):
    """Process one browser message and return its assistant response."""

    if not isinstance(message, str) or not message.strip():
        raise ValueError("Message cannot be empty.")

    message = message.strip()

    # Create a new independent conversation if necessary.
    if session_id is None:
        session_id = create_session(
            session_title=message[:50] or "New Conversation"
        )
        with _context_lock:
            _session_contexts[session_id] = _new_context()

    # Load history before saving the current user message.
    conversation_history = get_recent_messages(
        session_id,
        limit=30,
    )

    save_message(session_id, "user", message)

    normalized = normalize_command(message)

    # 1. Exit.
    if normalized in EXIT_COMMANDS:
        _clear_pending_action(session_id)

        response = "Goodbye. Have a productive day."

        return {
            "session_id": session_id,
            "intent": "EXIT",
            "response": _save_response(
                session_id, response, "EXIT"
            ),
        }

    # 2. Memory overwrite confirmation.
    memory_confirmation = _handle_memory_confirmation(
        session_id,
        message,
    )

    if memory_confirmation is not None:
        return {
            "session_id": session_id,
            "intent": "MEMORY_CONFIRMATION",
            "response": _save_response(
                session_id,
                memory_confirmation,
                "MEMORY_CONFIRMATION",
            ),
        }

    # 3. Incomplete memory command.
    if is_incomplete_memory_command(message):
        response = (
            "I didn't hear the value you want to save. "
            "Please repeat the complete command, for example: "
            "Remember that my current project is TGSR."
        )

        return {
            "session_id": session_id,
            "intent": "REMEMBER_INCOMPLETE",
            "response": _save_response(
                session_id,
                response,
                "REMEMBER_INCOMPLETE",
            ),
        }

    # 4. Confirmation without a pending action.
    context = _get_context(session_id)

    if (
        normalized in CONFIRM_COMMANDS
        and context["pending_action"] is None
    ):
        response = (
            "There is no pending action waiting for confirmation. "
            "Please tell me what you would like Xion to do."
        )

        return {
            "session_id": session_id,
            "intent": "NO_PENDING_CONFIRMATION",
            "response": _save_response(
                session_id,
                response,
                "NO_PENDING_CONFIRMATION",
            ),
        }

    # 5. Generic cancellation.
    if normalized in CANCEL_COMMANDS:
        _clear_pending_action(session_id)

        response = "Okay. I cancelled the pending action."

        return {
            "session_id": session_id,
            "intent": "CANCEL",
            "response": _save_response(
                session_id,
                response,
                "CANCEL",
            ),
        }

    # 6. Brain processing with this session's own context.
    context = _get_context(session_id)
    context["conversation_history"] = conversation_history

    intent_data = understand_command(message, context)

    if not isinstance(intent_data, dict):
        intent_data = {
            "intent": "UNKNOWN",
            "parameters": {},
        }

    intent = intent_data.get("intent", "UNKNOWN")
    parameters = intent_data.get("parameters", {})

    if not isinstance(intent, str):
        intent = "UNKNOWN"

    intent = intent.upper().strip()

    if not isinstance(parameters, dict):
        parameters = {}

    # 7. Validate memory and request confirmation before overwriting.
    if intent == "REMEMBER":
        key = parameters.get("key", "")
        value = parameters.get("value", "")

        key = key.strip() if isinstance(key, str) else ""
        value = value.strip() if isinstance(value, str) else ""

        if not key or not value:
            response = (
                "I need both the memory name and its value. "
                "Please provide the complete command."
            )

            return {
                "session_id": session_id,
                "intent": "REMEMBER_INCOMPLETE",
                "response": _save_response(
                    session_id,
                    response,
                    "REMEMBER_INCOMPLETE",
                    parameters,
                ),
            }

        canonical_key = normalize_memory_key(key)
        existing_value = get_memory(canonical_key)

        if (
            existing_value is not None
            and str(existing_value).strip() != value
        ):
            _set_pending_action(
                session_id,
                "UPDATE_MEMORY",
                {
                    "key": canonical_key,
                    "value": value,
                    "old_value": existing_value,
                },
            )

            response = (
                f"I already have {canonical_key} saved as "
                f"{existing_value}. Would you like me to "
                f"replace it with {value}?"
            )

            return {
                "session_id": session_id,
                "intent": "REMEMBER_CONFIRMATION_REQUIRED",
                "response": _save_response(
                    session_id,
                    response,
                    "REMEMBER_CONFIRMATION_REQUIRED",
                    parameters,
                ),
            }

    # 8. Ask for missing task names.
    if intent in TASK_INTENTS:
        task_name = parameters.get("task_name", "")

        if not isinstance(task_name, str):
            task_name = ""

        task_name = task_name.strip()

        if not task_name:
            pending_parameters = {}

            if intent == "ADD_TASK":
                priority = parameters.get("priority", "medium")

                if not isinstance(priority, str):
                    priority = "medium"

                priority = priority.lower().strip()

                if priority not in {"high", "medium", "low"}:
                    priority = "medium"

                pending_parameters = {
                    "task_name": "",
                    "priority": priority,
                }

                response = "What task should I add?"

            elif intent == "COMPLETE_TASK":
                pending_parameters = {"task_name": ""}
                response = "Which task should I complete?"

            else:
                pending_parameters = {"task_name": ""}
                response = "Which task should I delete?"

            _set_pending_action(
                session_id,
                intent,
                pending_parameters,
            )

            return {
                "session_id": session_id,
                "intent": intent,
                "response": _save_response(
                    session_id,
                    response,
                    intent,
                    parameters,
                ),
            }

    # 9. History, conversation, or normal router execution.
    if intent == "HISTORY_QUERY":
        response = answer_from_history(
            message,
            conversation_history,
        )
    elif intent == "CONVERSATION":
        response = intent_data.get("response")

        if not isinstance(response, str) or not response.strip():
            response = answer_conversation(
                message,
                conversation_history,
            )
        else:
            response = response.strip()
    else:
        response = process_intent(intent_data)

    # 10. Clear completed task follow-up state.
    if intent in TASK_INTENTS:
        _clear_pending_action(session_id)

    if not response:
        response = "I couldn't generate a response. Please try again."

    return {
        "session_id": session_id,
        "intent": intent,
        "response": _save_response(
            session_id,
            response,
            intent,
            parameters,
        ),
    }
