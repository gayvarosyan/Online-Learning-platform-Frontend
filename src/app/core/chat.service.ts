import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import { Observable, of } from 'rxjs';
import { API_BASE } from './api.config';
import { AuthService } from './auth.service';
import { ChatAttachment, ChatMessage, ConversationSummary, CursorPageResponse, Presence, SendChatMessageRequest } from './models';

const DEFAULT_PAGE_SIZE = 30;

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${API_BASE}/chat`;

  private client: Client | null = null;
  private pendingCallbacks: (() => void)[] = [];
  readonly connected = signal(false);

  getConversations(userId: number): Observable<ConversationSummary[]> {
    return this.http.get<ConversationSummary[]>(`${this.url}/conversations`, { params: { userId } });
  }

  resolveConversationId(userA: number, userB: number): Observable<{ conversationId: string }> {
    return this.http.get<{ conversationId: string }>(`${this.url}/conversations/id`, { params: { userA, userB } });
  }

  getMessages(conversationId: string, cursor?: string, limit = DEFAULT_PAGE_SIZE): Observable<CursorPageResponse<ChatMessage>> {
    let params = new HttpParams().set('conversationId', conversationId).set('limit', limit);
    if (cursor) {
      params = params.set('cursor', cursor);
    }
    return this.http.get<CursorPageResponse<ChatMessage>>(`${this.url}/messages`, { params });
  }

  markRead(conversationId: string, userId: number): Observable<void> {
    return this.http.patch<void>(`${this.url}/conversations/${conversationId}/read`, null, { params: { userId } });
  }

  sendMessageRest(request: SendChatMessageRequest): Observable<ChatMessage> {
    return this.http.post<ChatMessage>(`${this.url}/messages`, request);
  }

  editMessage(conversationId: string, messageId: string, senderId: number, content: string): Observable<ChatMessage> {
    return this.http.patch<ChatMessage>(`${this.url}/messages/${conversationId}/${messageId}`, { senderId, content });
  }

  deleteMessage(conversationId: string, messageId: string, senderId: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/messages/${conversationId}/${messageId}`, { params: { senderId } });
  }

  uploadAttachment(file: File): Observable<ChatAttachment> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ChatAttachment>(`${this.url}/attachments`, formData);
  }

  connect(onConnected: () => void): void {
    if (this.client) {
      if (this.connected()) {
        onConnected();
      } else {
        this.pendingCallbacks.push(onConnected);
      }
      return;
    }
    const token = this.auth.token();
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    this.client = new Client({
      brokerURL: `${protocol}//${window.location.host}/ws-chat`,
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 5000,
      onConnect: () => {
        this.connected.set(true);
        onConnected();
        this.pendingCallbacks.forEach((callback) => callback());
        this.pendingCallbacks = [];
      }
    });
    this.client.activate();
  }

  disconnect(): void {
    this.client?.deactivate();
    this.client = null;
    this.connected.set(false);
    this.pendingCallbacks = [];
  }

  subscribeToConversation(conversationId: string, onMessage: (message: ChatMessage) => void): StompSubscription | undefined {
    return this.client?.subscribe(`/topic/conversations/${conversationId}`, (frame: IMessage) => {
      onMessage(JSON.parse(frame.body) as ChatMessage);
    });
  }

  subscribeToConversationUpdates(conversationId: string, onUpdate: (message: ChatMessage) => void): StompSubscription | undefined {
    return this.client?.subscribe(`/topic/conversations/${conversationId}/updates`, (frame: IMessage) => {
      onUpdate(JSON.parse(frame.body) as ChatMessage);
    });
  }

  subscribeToInbox(userId: number, onMessage: (message: ChatMessage) => void): StompSubscription | undefined {
    return this.client?.subscribe(`/topic/users/${userId}/inbox`, (frame: IMessage) => {
      onMessage(JSON.parse(frame.body) as ChatMessage);
    });
  }

  sendViaSocket(request: SendChatMessageRequest): void {
    this.client?.publish({ destination: '/app/chat.send', body: JSON.stringify(request) });
  }

  markOnline(userId: number): void {
    this.client?.publish({ destination: '/app/presence.online', body: JSON.stringify({ userId }) });
  }

  subscribeToPresence(userId: number, onChange: (presence: Presence) => void): StompSubscription | undefined {
    return this.client?.subscribe(`/topic/presence/${userId}`, (frame: IMessage) => {
      onChange(JSON.parse(frame.body) as Presence);
    });
  }

  getPresence(userIds: number[]): Observable<Presence[]> {
    if (userIds.length === 0) {
      return of([]);
    }
    return this.http.get<Presence[]>(`${this.url}/presence`, { params: { userIds: userIds.join(',') } });
  }
}
