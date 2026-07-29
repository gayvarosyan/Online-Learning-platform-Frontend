import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ClassGroupService } from '../../core/class-group.service';
import { ToastService } from '../../core/toast.service';
import { EmptyState } from '../../core/empty-state';
import { MyClassGroup } from '../../core/models';
import { extractErrorMessage } from '../../core/error.util';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';

@Component({
  selector: 'app-my-groups',
  imports: [RouterLink, DatePipe, EmptyState, TranslatePipe],
  templateUrl: './my-groups.html',
  styleUrl: './my-groups.css'
})
export class MyGroups implements OnInit {
  private readonly classGroupService = inject(ClassGroupService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(TranslationService);

  readonly groups = signal<MyClassGroup[]>([]);
  readonly loading = signal(false);
  readonly respondingId = signal<number | null>(null);

  readonly invites = computed(() => this.groups().filter((g) => g.status === 'INVITED'));
  readonly active = computed(() => this.groups().filter((g) => g.status === 'ACTIVE'));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.classGroupService.getMine(this.auth.currentUser()!.id).subscribe({
      next: (groups) => {
        this.groups.set(groups);
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.loading.set(false);
      }
    });
  }

  respond(group: MyClassGroup, accept: boolean): void {
    this.respondingId.set(group.classGroupId);
    this.classGroupService.respond(group.classGroupId, this.auth.currentUser()!.id, accept).subscribe({
      next: () => {
        this.toast.success(accept
          ? this.i18n.translate('myGroups.acceptedToast', { name: group.name })
          : this.i18n.translate('myGroups.declinedToast', { name: group.name }));
        this.respondingId.set(null);
        this.load();
      },
      error: (err) => {
        this.toast.error(extractErrorMessage(err));
        this.respondingId.set(null);
      }
    });
  }
}
