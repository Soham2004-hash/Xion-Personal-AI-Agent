import json
import unittest
from unittest.mock import patch

from agent import brain
from api import assistant_service


class TestConversationOptimization(unittest.TestCase):

    def test_normalizer_preserves_conversation_response(self):
        result = brain._normalize_intent({
            "intent": "CONVERSATION",
            "parameters": {},
            "response": "You should aim for a consistent bedtime.",
        })

        self.assertEqual(result["intent"], "CONVERSATION")
        self.assertEqual(
            result["response"],
            "You should aim for a consistent bedtime.",
        )

    def test_normalizer_does_not_preserve_response_for_other_intents(self):
        result = brain._normalize_intent({
            "intent": "GET_TIME",
            "parameters": {},
            "response": "This should not be retained.",
        })

        self.assertEqual(result["intent"], "GET_TIME")
        self.assertNotIn("response", result)

    @patch("agent.brain.ollama.chat")
    def test_conversation_uses_exactly_one_model_call(self, mock_chat):
        mock_chat.return_value = {
            "message": {
                "content": json.dumps({
                    "intent": "CONVERSATION",
                    "parameters": {},
                    "response": (
                        "If you're feeling sleepy, "
                        "getting enough rest is a good idea."
                    ),
                })
            }
        }

        result = brain.understand_command("Should I sleep now?")

        self.assertEqual(result["intent"], "CONVERSATION")
        self.assertIn("response", result)
        self.assertEqual(mock_chat.call_count, 1)



    @patch("api.assistant_service.answer_conversation")
    @patch("api.assistant_service.understand_command")
    @patch("api.assistant_service.save_message")
    @patch(
        "api.assistant_service.get_recent_messages",
        return_value=[],
    )
    def test_api_uses_classifier_response_without_fallback(
        self,
        mock_history,
        mock_save,
        mock_understand,
        mock_fallback,
    ):
        session_id = "test-conversation-optimization"

        mock_understand.return_value = {
            "intent": "CONVERSATION",
            "parameters": {},
            "response": "Getting enough rest is important.",
        }

        assistant_service._session_contexts.pop(session_id, None)

        try:
            result = assistant_service.process_message(
                "Should I sleep now?",
                session_id=session_id,
            )
        finally:
            assistant_service._session_contexts.pop(session_id, None)

        self.assertEqual(result["intent"], "CONVERSATION")
        self.assertEqual(
            result["response"],
            "Getting enough rest is important.",
        )
        mock_understand.assert_called_once()
        mock_fallback.assert_not_called()


if __name__ == "__main__":
    unittest.main(verbosity=2)
