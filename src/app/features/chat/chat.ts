import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { StompSubscription } from '@stomp/stompjs';
import { AuthService } from '../../core/auth.service';
import { ChatService } from '../../core/chat.service';
import { computeInitials } from '../../core/initials.util';
import { Avatar } from '../../core/avatar';
import { Icon } from '../../core/icon';
import { EmptyState } from '../../core/empty-state';
import { extractErrorMessage } from '../../core/error.util';
import { exceedsMaxSize, isAllowedFileType } from '../../core/file-validation.util';
import { ChatMessage, ConversationSummary, Presence, SendChatMessageRequest, User } from '../../core/models';
import { UserService } from '../../core/user.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { RoleLabelPipe } from '../../core/i18n/role-label.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { RelativeTimePipe } from '../../core/relative-time.pipe';

const MAX_ATTACHMENT_SIZE_BYTES = 25 * 1024 * 1024;
const ALLOWED_ATTACHMENT_TYPES = ['application/pdf', 'application/zip', 'application/x-zip-compressed', 'image/jpeg', 'image/png', 'image/webp', 'image/gif'];

@Component({
  selector: 'app-chat',
  imports: [FormsModule, DatePipe, Avatar, Icon, EmptyState, TranslatePipe, RoleLabelPipe, RelativeTimePipe],
  templateUrl: './chat.html'
})
export class Chat implements OnInit, OnDestroy {
  private readonly chatService = inject(ChatService);
  private readonly auth = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(TranslationService);

  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('attachmentInput');

  readonly conversations = signal<ConversationSummary[]>([]);
  readonly activeConversationId = signal<string | null>(null);
  readonly activeOtherUserId = signal<number | null>(null);
  readonly activeOtherUser = computed(() => {
    const id = this.activeOtherUserId();
    return id === null ? null : this.usersById().get(id) ?? null;
  });
  readonly usersById = signal<Map<number, User>>(new Map());
  readonly presenceByUser = signal<Map<number, Presence>>(new Map());
  readonly messages = signal<ChatMessage[]>([]);
  readonly nextCursor = signal<string | null>(null);
  readonly hasMore = signal(false);
  readonly loadingMessages = signal(false);
  readonly loadingOlder = signal(false);
  readonly connected = signal(false);
  readonly uploadingAttachment = signal(false);
  readonly sending = signal(false);
  readonly error = signal('');

  draft = '';

  readonly editingMessageId = signal<string | null>(null);
  editDraft = '';

  private activeSubscription?: StompSubscription;
  private updatesSubscription?: StompSubscription;
  private inboxSubscription?: StompSubscription;
  private presenceSubscription?: StompSubscription;

  readonly me = computed(() => this.auth.currentUser()!);
  readonly totalUnread = computed(() => this.conversations().reduce((sum, c) => sum + c.unreadCount, 0));

  ngOnInit(): void {
    this.loadConversations();
    this.chatService.connect(() => {
      this.connected.set(true);
      this.inboxSubscription = this.chatService.subscribeToInbox(this.me().id, () => this.loadConversations());

      const withUserId = this.route.snapshot.queryParamMap.get('with');
      if (withUserId) {
        this.openConversationWith(Number(withUserId));
      }
    });
  }

  ngOnDestroy(): void {
    this.activeSubscription?.unsubscribe();
    this.updatesSubscription?.unsubscribe();
    this.inboxSubscription?.unsubscribe();
    this.presenceSubscription?.unsubscribe();
  }

  loadConversations(): void {
    this.chatService.getConversations(this.me().id).subscribe({
      next: (list) => {
        this.conversations.set(list);
        list.forEach((conversation) => this.ensureUserCached(conversation.otherUserId));
        this.refreshPresence(list.map((conversation) => conversation.otherUserId));
      },
      error: (err) => this.error.set(extractErrorMessage(err))
    });
  }

  userFor(userId: number): User | null {
    return this.usersById().get(userId) ?? null;
  }

  presenceFor(userId: number | null): Presence | null {
    return userId === null ? null : this.presenceByUser().get(userId) ?? null;
  }

  initialsFor(user: User | null): string {
    return computeInitials(user?.fullName);
  }

  private refreshPresence(userIds: number[]): void {
    const unique = [...new Set(userIds)];
    if (unique.length === 0) {
      return;
    }
    this.chatService.getPresence(unique).subscribe({
      next: (list) => {
        const map = new Map(this.presenceByUser());
        list.forEach((presence) => map.set(presence.userId, presence));
        this.presenceByUser.set(map);
      },
      error: () => undefined
    });
  }

  private ensureUserCached(userId: number): void {
    if (this.usersById().has(userId)) {
      return;
    }
    this.userService.getById(userId).subscribe({
      next: (user) => {
        const map = new Map(this.usersById());
        map.set(userId, user);
        this.usersById.set(map);
      },
      error: (err) => this.error.set(extractErrorMessage(err))
    });
  }

  openConversation(summary: ConversationSummary): void {
    this.openConversationWith(summary.otherUserId, summary.conversationId);
  }

  openConversationWith(otherUserId: number, knownConversationId?: string): void {
    this.error.set('');
    this.activeOtherUserId.set(otherUserId);
    this.ensureUserCached(otherUserId);
    this.refreshPresence([otherUserId]);

    this.presenceSubscription?.unsubscribe();
    this.presenceSubscription = this.chatService.subscribeToPresence(otherUserId, (presence) => {
      const map = new Map(this.presenceByUser());
      map.set(presence.userId, presence);
      this.presenceByUser.set(map);
    });

    if (knownConversationId) {
      this.enterConversation(knownConversationId);
    } else {
      this.chatService.resolveConversationId(this.me().id, otherUserId).subscribe({
        next: (res) => this.enterConversation(res.conversationId),
        error: (err) => this.error.set(extractErrorMessage(err))
      });
    }
  }

  private enterConversation(conversationId: string): void {
    this.activeConversationId.set(conversationId);
    this.messages.set([]);
    this.nextCursor.set(null);
    this.editingMessageId.set(null);
    this.activeSubscription?.unsubscribe();
    this.activeSubscription = this.chatService.subscribeToConversation(conversationId, (message) => this.onLiveMessage(message));
    this.updatesSubscription?.unsubscribe();
    this.updatesSubscription = this.chatService.subscribeToConversationUpdates(conversationId, (message) => this.onMessageUpdated(message));
    this.loadMessages(conversationId);
    this.chatService.markRead(conversationId, this.me().id).subscribe({
      next: () => this.loadConversations(),
      error: (err) => this.error.set(extractErrorMessage(err))
    });
  }

  private loadMessages(conversationId: string): void {
    this.loadingMessages.set(true);
    this.chatService.getMessages(conversationId).subscribe({
      next: (page) => {
        this.messages.set([...page.content].reverse());
        this.nextCursor.set(page.nextCursor);
        this.hasMore.set(page.hasMore);
        this.loadingMessages.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loadingMessages.set(false);
      }
    });
  }

  loadOlder(): void {
    const conversationId = this.activeConversationId();
    const cursor = this.nextCursor();
    if (!conversationId || !cursor) {
      return;
    }
    this.loadingOlder.set(true);
    this.chatService.getMessages(conversationId, cursor).subscribe({
      next: (page) => {
        this.messages.set([...[...page.content].reverse(), ...this.messages()]);
        this.nextCursor.set(page.nextCursor);
        this.hasMore.set(page.hasMore);
        this.loadingOlder.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loadingOlder.set(false);
      }
    });
  }

  send(): void {
    const content = this.draft.trim();
    const otherUser = this.activeOtherUser();
    if (!content || !otherUser) {
      return;
    }
    this.draft = '';
    this.dispatch({ senderId: this.me().id, recipientId: otherUser.id, content });
  }

  triggerAttachmentSelect(): void {
    this.fileInput()?.nativeElement.click();
  }

  onAttachmentSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const otherUser = this.activeOtherUser();
    if (!file || !otherUser) {
      return;
    }
    if (!isAllowedFileType(file, ALLOWED_ATTACHMENT_TYPES)) {
      this.error.set(this.i18n.translate('chat.unsupportedAttachmentType'));
      return;
    }
    if (exceedsMaxSize(file, MAX_ATTACHMENT_SIZE_BYTES)) {
      this.error.set(this.i18n.translate('chat.attachmentTooLarge'));
      return;
    }

    this.uploadingAttachment.set(true);
    this.chatService.uploadAttachment(file).subscribe({
      next: (attachment) => {
        this.uploadingAttachment.set(false);
        this.dispatch({
          senderId: this.me().id,
          recipientId: otherUser.id,
          content: null,
          attachmentKey: attachment.key,
          attachmentFileName: attachment.fileName
        });
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.uploadingAttachment.set(false);
      }
    });
  }

  private dispatch(request: SendChatMessageRequest): void {
    if (this.connected()) {
      this.chatService.sendViaSocket(request);
      return;
    }
    this.sending.set(true);
    this.chatService.sendMessageRest(request).subscribe({
      next: (message) => {
        this.messages.set([...this.messages(), message]);
        this.sending.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.sending.set(false);
      }
    });
  }

  private onLiveMessage(message: ChatMessage): void {
    this.messages.set([...this.messages(), message]);
    if (message.recipientId === this.me().id) {
      this.chatService.markRead(message.conversationId, this.me().id).subscribe({
        next: () => this.loadConversations(),
        error: (err) => this.error.set(extractErrorMessage(err))
      });
    } else {
      this.loadConversations();
    }
  }

  private onMessageUpdated(message: ChatMessage): void {
    this.messages.set(this.messages().map((existing) => (existing.messageId === message.messageId ? message : existing)));
  }

  canModify(message: ChatMessage): boolean {
    return message.senderId === this.me().id && !message.deleted;
  }

  startEdit(message: ChatMessage): void {
    if (!message.content) {
      return;
    }
    this.editingMessageId.set(message.messageId);
    this.editDraft = message.content;
  }

  cancelEdit(): void {
    this.editingMessageId.set(null);
  }

  confirmEdit(message: ChatMessage): void {
    const content = this.editDraft.trim();
    const conversationId = this.activeConversationId();
    if (!content || !conversationId) {
      return;
    }
    this.chatService.editMessage(conversationId, message.messageId, this.me().id, content).subscribe({
      next: (updated) => {
        this.onMessageUpdated(updated);
        this.editingMessageId.set(null);
      },
      error: (err) => this.error.set(extractErrorMessage(err))
    });
  }

  deleteMessage(message: ChatMessage): void {
    const conversationId = this.activeConversationId();
    if (!conversationId || !confirm(this.i18n.translate('chat.deleteMessageConfirm'))) {
      return;
    }
    this.chatService.deleteMessage(conversationId, message.messageId, this.me().id).subscribe({
      next: () => this.messages.set(this.messages().map((existing) =>
        existing.messageId === message.messageId ? { ...existing, deleted: true, content: null, attachmentFileName: null, attachmentUrl: null } : existing)),
      error: (err) => this.error.set(extractErrorMessage(err))
    });
  }
}
