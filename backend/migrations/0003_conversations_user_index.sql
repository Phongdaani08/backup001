-- Conversations are now listed and ownership-checked by user_id on every
-- request (see CurrentUser extractor + ConversationStore::assert_owner /
-- list_for_user), so this needs an index or it'll table-scan as the table
-- grows.
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
