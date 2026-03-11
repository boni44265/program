// Evaara Multi-Agent Team Inbox System
// Manages agent profiles, conversation routing, and handoff queues

const agents = new Map();
const conversations = new Map();
const handoffQueue = [];

// Pre-loaded demo agents
const defaultAgents = [
  { id: 'agent-001', name: 'Rahul Sharma', role: 'senior_agent', department: 'sales', status: 'online', skills: ['apple', 'samsung', 'pixel', 'bulk_orders'], maxConversations: 5 },
  { id: 'agent-002', name: 'Priya Patel', role: 'agent', department: 'support', status: 'online', skills: ['returns', 'warranty', 'delivery', 'complaints'], maxConversations: 5 },
  { id: 'agent-003', name: 'Amit Kumar', role: 'agent', department: 'sales', status: 'busy', skills: ['samsung', 'pixel', 'financing', 'cod'], maxConversations: 5 },
  { id: 'agent-004', name: 'Sneha Reddy', role: 'team_lead', department: 'support', status: 'offline', skills: ['escalation', 'refunds', 'vip_customers'], maxConversations: 3 },
  // Added new users/agents
  { id: 'agent-005', name: 'Vikram Singh', role: 'agent', department: 'sales', status: 'online', skills: ['bulk_orders', 'b2b', 'corporate'], maxConversations: 4 },
  { id: 'agent-006', name: 'Aisha Khan', role: 'agent', department: 'support', status: 'online', skills: ['warranty', 'repairs', 'general_enquiry'], maxConversations: 5 }
];

// Initialize default agents
defaultAgents.forEach(a => {
  agents.set(a.id, {
    ...a,
    activeConversations: [],
    totalHandled: Math.floor(Math.random() * 50) + 10,
    avgResponseTime: Math.floor(Math.random() * 60) + 30, // seconds
    rating: (4 + Math.random()).toFixed(1),
    joinedAt: new Date(Date.now() - Math.random() * 30 * 86400000)
  });
});

function getAgent(agentId) {
  return agents.get(agentId) || null;
}

function getAllAgents() {
  return Array.from(agents.values());
}

function getOnlineAgents() {
  return getAllAgents().filter(a => a.status === 'online');
}

function setAgentStatus(agentId, status) {
  const agent = agents.get(agentId);
  if (!agent) return null;
  agent.status = status;
  return agent;
}

// New agent functions
function addAgent(agentData) {
  if (agents.has(agentData.id)) return false;
  agents.set(agentData.id, {
    ...agentData,
    activeConversations: [],
    totalHandled: 0,
    avgResponseTime: 0,
    rating: 0,
    joinedAt: new Date()
  });
  return agents.get(agentData.id);
}

function removeAgent(agentId) {
  return agents.delete(agentId);
}

// Auto-assign conversation to best available agent
function assignConversation(customerId, context = {}) {
  const { topic, brand, priority } = context;
  const online = getOnlineAgents();

  if (online.length === 0) {
    // Queue for later
    const ticket = {
      id: 'TKT-' + String(handoffQueue.length + 1).padStart(4, '0'),
      customerId,
      context,
      priority: priority || 'normal',
      status: 'queued',
      createdAt: new Date(),
      assignedTo: null
    };
    handoffQueue.push(ticket);
    return { assigned: false, ticket, message: 'All agents are currently busy. You are in queue.' };
  }

  // Score agents based on skills match and current load
  let bestAgent = null;
  let bestScore = -1;

  for (const agent of online) {
    if (agent.activeConversations.length >= agent.maxConversations) continue;

    let score = 10 - agent.activeConversations.length; // prefer less busy

    // Skill matching
    if (brand && agent.skills.includes(brand)) score += 5;
    if (topic === 'returns' && agent.skills.includes('returns')) score += 5;
    if (topic === 'warranty' && agent.skills.includes('warranty')) score += 5;
    if (topic === 'bulk' && agent.skills.includes('bulk_orders')) score += 5;
    if (priority === 'high' && agent.skills.includes('escalation')) score += 5;
    if (agent.role === 'senior_agent' || agent.role === 'team_lead') score += 2;

    if (score > bestScore) {
      bestScore = score;
      bestAgent = agent;
    }
  }

  if (!bestAgent) {
    // All online agents are at max capacity — queue instead
    const ticket = {
      id: 'TKT-' + String(handoffQueue.length + 1).padStart(4, '0'),
      customerId,
      context,
      priority: priority || 'normal',
      status: 'queued',
      createdAt: new Date(),
      assignedTo: null
    };
    handoffQueue.push(ticket);
    return { assigned: false, ticket, message: 'All agents are at capacity. You are in queue.' };
  }

  const conv = {
    id: 'CONV-' + String(conversations.size + 1).padStart(4, '0'),
    customerId,
    agentId: bestAgent.id,
    agentName: bestAgent.name,
    context,
    status: 'active',
    messages: [],
    startedAt: new Date(),
    resolvedAt: null
  };

  conversations.set(conv.id, conv);
  bestAgent.activeConversations.push(conv.id);

  return { assigned: true, conversation: conv, agent: bestAgent };
}

function addAgentMessage(convId, agentId, text) {
  const conv = conversations.get(convId);
  if (!conv) return null;
  conv.messages.push({ from: 'agent', agentId, text, time: new Date() });
  return conv;
}

function addCustomerMessage(convId, text) {
  const conv = conversations.get(convId);
  if (!conv) return null;
  conv.messages.push({ from: 'customer', text, time: new Date() });
  return conv;
}

function resolveConversation(convId, resolution = '') {
  const conv = conversations.get(convId);
  if (!conv) return null;
  conv.status = 'resolved';
  conv.resolvedAt = new Date();
  conv.resolution = resolution;

  // Free up agent
  const agent = agents.get(conv.agentId);
  if (agent) {
    agent.activeConversations = agent.activeConversations.filter(id => id !== convId);
    agent.totalHandled++;
  }

  // Check queue
  if (handoffQueue.length > 0) {
    const nextTicket = handoffQueue.find(t => t.status === 'queued');
    if (nextTicket && agent) {
      nextTicket.status = 'assigned';
      nextTicket.assignedTo = agent.id;
    }
  }

  return conv;
}

function transferConversation(convId, newAgentId) {
  const conv = conversations.get(convId);
  const newAgent = agents.get(newAgentId);
  if (!conv || !newAgent) return null;

  // Remove from old agent
  const oldAgent = agents.get(conv.agentId);
  if (oldAgent) {
    oldAgent.activeConversations = oldAgent.activeConversations.filter(id => id !== convId);
  }

  conv.agentId = newAgentId;
  conv.agentName = newAgent.name;
  newAgent.activeConversations.push(convId);
  conv.messages.push({ from: 'system', text: `Transferred to ${newAgent.name}`, time: new Date() });

  return conv;
}

function getConversation(convId) {
  return conversations.get(convId) || null;
}

function getAllConversations() {
  return Array.from(conversations.values());
}

function getActiveConversations() {
  return getAllConversations().filter(c => c.status === 'active');
}

function getQueue() {
  return handoffQueue.filter(t => t.status === 'queued');
}

function getInboxStats() {
  const allConvs = getAllConversations();
  const active = allConvs.filter(c => c.status === 'active');
  const resolved = allConvs.filter(c => c.status === 'resolved');
  const agentList = getAllAgents();
  const onlineCount = agentList.filter(a => a.status === 'online').length;

  return {
    totalConversations: allConvs.length,
    activeConversations: active.length,
    resolvedConversations: resolved.length,
    queueLength: getQueue().length,
    totalAgents: agentList.length,
    onlineAgents: onlineCount,
    avgResponseTime: agentList.length > 0
      ? Math.round(agentList.reduce((s, a) => s + a.avgResponseTime, 0) / agentList.length)
      : 0
  };
}

module.exports = {
  getAgent, getAllAgents, getOnlineAgents, setAgentStatus,
  addAgent, removeAgent,
  assignConversation, addAgentMessage, addCustomerMessage,
  resolveConversation, transferConversation,
  getConversation, getAllConversations, getActiveConversations,
  getQueue, getInboxStats
};
