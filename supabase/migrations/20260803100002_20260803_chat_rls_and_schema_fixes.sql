-- Add agent_id to conversations for proper data isolation
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS agent_id uuid REFERENCES profiles(id);

-- Drop existing permissive policies on conversations and messages
DROP POLICY IF EXISTS select_conversations ON conversations;
DROP POLICY IF EXISTS insert_conversations ON conversations;
DROP POLICY IF EXISTS update_conversations ON conversations;
DROP POLICY IF EXISTS select_messages ON messages;
DROP POLICY IF EXISTS insert_messages ON messages;
DROP POLICY IF EXISTS update_messages ON messages;

-- Conversations: only founder, assigned agent, or admin can access
CREATE POLICY select_own_conversations ON conversations FOR SELECT
  TO authenticated USING (
    founder_id = auth.uid()
    OR agent_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

CREATE POLICY insert_own_conversations ON conversations FOR INSERT
  TO authenticated WITH CHECK (
    founder_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

CREATE POLICY update_own_conversations ON conversations FOR UPDATE
  TO authenticated USING (
    founder_id = auth.uid() OR agent_id = auth.uid()
  ) WITH CHECK (
    founder_id = auth.uid() OR agent_id = auth.uid()
  );

-- Messages: only participants of the parent conversation
CREATE POLICY select_own_messages ON messages FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.founder_id = auth.uid() OR c.agent_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

CREATE POLICY insert_own_messages ON messages FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.founder_id = auth.uid() OR c.agent_id = auth.uid())
    )
  );

CREATE POLICY update_own_messages ON messages FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.founder_id = auth.uid() OR c.agent_id = auth.uid())
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.founder_id = auth.uid() OR c.agent_id = auth.uid())
    )
  );

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversations_company_id ON conversations(company_id);
CREATE INDEX IF NOT EXISTS idx_conversations_founder_id ON conversations(founder_id);
CREATE INDEX IF NOT EXISTS idx_conversations_agent_id ON conversations(agent_id);
