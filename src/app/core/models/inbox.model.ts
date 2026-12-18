export interface ContactRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactSent {
  id: number;
  in_inbox: boolean;
}

export type TicketStatus = 'open' | 'answered' | 'closed';

export interface ContactSummary {
  id: number;
  subject: string;
  name: string;
  email: string;
  status: TicketStatus;
  created_at: string;
  updated_at: string;
  last_message_at: string;
  reply_count: number;
  last_from_staff: boolean;
}

export interface ThreadMessage {
  id: number;
  from_staff: boolean;
  author_name: string;
  body: string;
  created_at: string;
}

export interface ContactThread extends Omit<ContactSummary, 'reply_count' | 'last_from_staff'> {
  messages: ThreadMessage[];
}

export type NotificationType = 'ticket_reply' | 'order_status' | 'collection_drop';

export interface AppNotification {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPage {
  items: AppNotification[];
  total: number;
  page: number;
  page_size: number;
  unread_count: number;
}
