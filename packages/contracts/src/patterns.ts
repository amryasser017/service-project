/**
 * TCP message patterns. Each pattern is part of a service's public contract:
 * renaming one is a breaking change for every caller (gateway or service).
 * Payloads always follow { actor?, ...data } where actor is the verified user.
 */
export const PROFILE = {
  health: { cmd: 'profile.health' },
  me: { cmd: 'profile.me' },
  get: { cmd: 'profile.get' },
  batch: { cmd: 'profile.batch' },
  update: { cmd: 'profile.update' },
  addSkill: { cmd: 'profile.skill.add' },
  updateSkill: { cmd: 'profile.skill.update' },
  removeSkill: { cmd: 'profile.skill.remove' },
  searchSkills: { cmd: 'profile.skills.search' },
  matches: { cmd: 'profile.matches' },
  mentors: { cmd: 'profile.mentors' },
  updateMentor: { cmd: 'profile.mentor.update' },
  categories: { cmd: 'profile.categories' },
  createCategory: { cmd: 'profile.category.create' },
  deleteCategory: { cmd: 'profile.category.delete' },
  stats: { cmd: 'profile.stats' },
  directory: { cmd: 'profile.directory' },
} as const;

export const WALLET = {
  health: { cmd: 'wallet.health' },
  get: { cmd: 'wallet.get' },
  transactions: { cmd: 'wallet.transactions' },
  hold: { cmd: 'wallet.hold' },
  capture: { cmd: 'wallet.capture' },
  release: { cmd: 'wallet.release' },
  adjust: { cmd: 'wallet.admin.adjust' },
  ledger: { cmd: 'wallet.admin.ledger' },
  stats: { cmd: 'wallet.stats' },
} as const;

export const EXCHANGE = {
  health: { cmd: 'exchange.health' },
  create: { cmd: 'exchange.create' },
  list: { cmd: 'exchange.list' },
  get: { cmd: 'exchange.get' },
  respond: { cmd: 'exchange.respond' },
  cancel: { cmd: 'exchange.cancel' },
  confirm: { cmd: 'exchange.confirm' },
  dispute: { cmd: 'exchange.dispute' },
  review: { cmd: 'exchange.review' },
  resolve: { cmd: 'exchange.admin.resolve' },
  adminList: { cmd: 'exchange.admin.list' },
  stats: { cmd: 'exchange.stats' },
  /** Short polling: a small status snapshot the exchange page asks for every few seconds. */
  status: { cmd: 'exchange.status' },
} as const;

export const MENTORSHIP = {
  health: { cmd: 'mentorship.health' },
  request: { cmd: 'mentorship.request' },
  list: { cmd: 'mentorship.list' },
  get: { cmd: 'mentorship.get' },
  respond: { cmd: 'mentorship.respond' },
  end: { cmd: 'mentorship.end' },
  schedule: { cmd: 'mentorship.session.schedule' },
  updateSession: { cmd: 'mentorship.session.update' },
  feedback: { cmd: 'mentorship.session.feedback' },
  mentorReviews: { cmd: 'mentorship.mentor.reviews' },
  stats: { cmd: 'mentorship.stats' },
} as const;

export const COMMUNITY = {
  health: { cmd: 'community.health' },
  list: { cmd: 'community.groups.list' },
  get: { cmd: 'community.groups.get' },
  create: { cmd: 'community.groups.create' },
  update: { cmd: 'community.groups.update' },
  remove: { cmd: 'community.groups.remove' },
  join: { cmd: 'community.groups.join' },
  leave: { cmd: 'community.groups.leave' },
  mine: { cmd: 'community.groups.mine' },
  posts: { cmd: 'community.posts.list' },
  createPost: { cmd: 'community.posts.create' },
  reply: { cmd: 'community.posts.reply' },
  rsvp: { cmd: 'community.posts.rsvp' },
  removePost: { cmd: 'community.posts.remove' },
  stats: { cmd: 'community.stats' },
} as const;

export const MESSAGING = {
  health: { cmd: 'messaging.health' },
  conversations: { cmd: 'messaging.conversations' },
  open: { cmd: 'messaging.open' },
  get: { cmd: 'messaging.get' },
  messages: { cmd: 'messaging.messages' },
  send: { cmd: 'messaging.send' },
  read: { cmd: 'messaging.read' },
  unread: { cmd: 'messaging.unread' },
  /** Long polling: waits until a newer message exists or the wait time ends. */
  poll: { cmd: 'messaging.poll' },
} as const;

export const NOTIFICATION = {
  health: { cmd: 'notification.health' },
  list: { cmd: 'notification.list' },
  read: { cmd: 'notification.read' },
  readAll: { cmd: 'notification.readAll' },
  unread: { cmd: 'notification.unread' },
} as const;
