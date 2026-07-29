import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { AssistantService } from '../../core/assistant.service';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { extractErrorMessage } from '../../core/error.util';
import { AssistantMessage, User } from '../../core/models';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

@Component({
  selector: 'app-assistant',
  imports: [DatePipe, FormsModule, TranslatePipe],
  templateUrl: './assistant.html'
})
export class Assistant implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly assistantService = inject(AssistantService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly user = signal<User | null>(this.auth.currentUser());
  readonly messages = signal<AssistantMessage[]>([]);
  readonly loading = signal(false);
  readonly sending = signal(false);
  readonly error = signal('');

  draft = '';

  ngOnInit(): void {
    const current = this.user();
    if (!current) {
      return;
    }
    this.loading.set(true);
    this.assistantService.listByUser(current.id).subscribe({
      next: (list) => {
        this.messages.set(list);
        this.loading.set(false);
        this.runQueryParamAction(current.id);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  send(): void {
    const current = this.user();
    const message = this.draft.trim();
    if (!current || !message || this.sending()) {
      return;
    }
    this.draft = '';
    this.messages.update((list) => [...list, { role: 'USER', content: message, createdAt: new Date().toISOString() }]);
    this.runAction(this.assistantService.chat(current.id, message));
  }

  getRecommendations(): void {
    const current = this.user();
    if (!current || this.sending()) {
      return;
    }
    this.runAction(this.assistantService.recommend(current.id));
  }

  private runQueryParamAction(userId: number): void {
    const params = this.route.snapshot.queryParamMap;
    const explainCourseId = params.get('explainCourseId');
    const explainLessonId = params.get('explainLessonId');
    const summarizeLessonId = params.get('summarizeLessonId');
    const summarizeMaterialId = params.get('summarizeMaterialId');

    if (explainCourseId && explainLessonId) {
      this.runAction(this.assistantService.explainLesson(userId, Number(explainCourseId), Number(explainLessonId)));
    } else if (summarizeLessonId && summarizeMaterialId) {
      this.runAction(this.assistantService.summarizeMaterial(userId, Number(summarizeLessonId), Number(summarizeMaterialId)));
    }
  }

  private runAction(request: Observable<AssistantMessage>): void {
    this.sending.set(true);
    request.subscribe({
      next: () => this.reloadHistory(),
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.sending.set(false);
      }
    });
  }

  private reloadHistory(): void {
    const current = this.user();
    if (!current) {
      return;
    }
    this.assistantService.listByUser(current.id).subscribe({
      next: (list) => {
        this.messages.set(list);
        this.sending.set(false);
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.sending.set(false);
      }
    });
  }
}
