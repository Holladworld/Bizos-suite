import { supabase } from './supabase'
import { logAuditEvent } from './audit'

function handleError(error, fallback = 'Operation failed') {
  const msg = error?.message || fallback
  return { error: msg, data: null }
}

export const chatApi = {
  async listConversations(userId, role) {
    let query = supabase.from('conversations').select('*')
    if (role === 'admin') {
      // admins see all
    } else if (role === 'founder') {
      query = query.eq('founder_id', userId)
    } else {
      query = query.eq('agent_id', userId)
    }
    const { data, error } = await query.order('created_at', { ascending: false })
    if (error) return handleError(error)
    return { data: data || [], error: null }
  },

  async getConversation(conversationId) {
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq('id', conversationId)
      .maybeSingle()
    if (error) return handleError(error)
    return { data, error: null }
  },

  async listMessages(conversationId) {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
    if (error) return handleError(error)
    return { data: data || [], error: null }
  },

  async sendMessage(conversationId, { senderType, senderEmail, body, attachmentUrl, attachmentName }) {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_type: senderType,
        sender_email: senderEmail,
        body,
        attachment_url: attachmentUrl || null,
        attachment_name: attachmentName || null,
      })
      .select()
      .single()
    if (error) return handleError(error)

    const { data: conv } = await supabase
      .from('conversations')
      .select('company_id, founder_id, agent_id')
      .eq('id', conversationId)
      .maybeSingle()

    if (conv?.company_id) {
      await logAuditEvent({
        company_id: conv.company_id,
        action: 'chat.message_sent',
        actor: senderEmail || senderType,
        details: body ? body.slice(0, 100) : `Attachment: ${attachmentName}`,
      })
    }

    const recipientId = senderType === 'founder' ? conv?.agent_id : conv?.founder_id
    if (recipientId) {
      await supabase.from('notifications').insert({
        user_id: recipientId,
        type: 'chat_message',
        title: `New message from ${senderEmail || senderType}`,
        message: body ? body.slice(0, 200) : `Attachment: ${attachmentName}`,
        data: { conversation_id: conversationId },
      })
    }

    return { data, error: null }
  },

  async markRead(conversationId, userId) {
    const { error } = await supabase
      .from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .is('read_at', null)
    return error ? handleError(error) : { error: null }
  },

  async createConversation({ companyId, founderId, agentRequestId, agentId, agentEmail }) {
    const { data: existing } = await supabase
      .from('conversations')
      .select('*')
      .eq('agent_request_id', agentRequestId)
      .maybeSingle()
    if (existing) return { data: existing, error: null }

    const { data, error } = await supabase
      .from('conversations')
      .insert({
        company_id: companyId,
        founder_id: founderId,
        agent_request_id: agentRequestId,
        agent_id: agentId,
        agent_email: agentEmail,
        status: 'active',
      })
      .select()
      .single()
    if (error) return handleError(error)
    return { data, error: null }
  },

  async canInitiateChat(userId, agentRequestId) {
    const { data: req } = await supabase
      .from('agent_requests')
      .select('status, agent_id, company_id')
      .eq('id', agentRequestId)
      .maybeSingle()
    if (!req) return { allowed: false, reason: 'Request not found' }
    if (req.status !== 'Assigned' && req.status !== 'Client Review' && req.status !== 'Finalized') {
      return { allowed: false, reason: `Agent has not accepted this request yet (status: ${req.status})` }
    }
    return { allowed: true, agentId: req.agent_id, companyId: req.company_id }
  },

  async getNotifications(userId) {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20)
    if (error) return handleError(error)
    return { data: data || [], error: null }
  },

  async markNotificationRead(id) {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', id)
    return error ? handleError(error) : { error: null }
  },
}
