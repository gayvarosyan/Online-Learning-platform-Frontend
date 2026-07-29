import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { EmptyState } from '../../core/empty-state';
import { extractErrorMessage } from '../../core/error.util';
import { exceedsMaxSize, isAllowedFileType } from '../../core/file-validation.util';
import { Icon } from '../../core/icon';
import { ResourceItem } from '../../core/models';
import { paginatorNext, paginatorPrev } from '../../core/paginator.util';
import { ResourceService } from '../../core/resource.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';

interface Breadcrumb {
  id: number | null;
  name: string;
}

const MAX_FILE_SIZE_BYTES = 200 * 1024 * 1024;
const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/x-zip-compressed',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime'
];

@Component({
  selector: 'app-resources',
  imports: [FormsModule, DatePipe, Icon, EmptyState, TranslatePipe],
  templateUrl: './resources.html'
})
export class Resources implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly resourceService = inject(ResourceService);
  private readonly i18n = inject(TranslationService);

  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  readonly items = signal<ResourceItem[]>([]);
  readonly breadcrumbs = signal<Breadcrumb[]>([{ id: null, name: 'My Files' }]);
  readonly loading = signal(false);
  readonly uploading = signal(false);
  readonly error = signal('');

  readonly page = signal(0);
  readonly totalPages = signal(0);
  readonly totalElements = signal(0);

  readonly creatingFolder = signal(false);
  readonly savingFolder = signal(false);
  newFolderName = '';

  readonly renamingId = signal<number | null>(null);
  renameDraft = '';

  search = '';

  private get ownerId(): number {
    return this.auth.currentUser()!.id;
  }

  private get currentParentId(): number | null {
    return this.breadcrumbs()[this.breadcrumbs().length - 1].id;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.resourceService
      .list({ ownerId: this.ownerId, parentId: this.currentParentId, search: this.search, page: this.page() })
      .subscribe({
        next: (res) => {
          this.items.set(res.content);
          this.totalPages.set(res.totalPages);
          this.totalElements.set(res.totalElements);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(extractErrorMessage(err));
          this.loading.set(false);
        }
      });
  }

  applySearch(): void {
    this.page.set(0);
    this.load();
  }

  prev(): void {
    paginatorPrev(this.page, () => this.load());
  }

  next(): void {
    paginatorNext(this.page, this.totalPages, () => this.load());
  }

  openFolder(item: ResourceItem): void {
    if (item.itemType !== 'FOLDER') {
      return;
    }
    this.search = '';
    this.breadcrumbs.update((crumbs) => [...crumbs, { id: item.id, name: item.name }]);
    this.page.set(0);
    this.load();
  }

  goToBreadcrumb(index: number): void {
    this.breadcrumbs.update((crumbs) => crumbs.slice(0, index + 1));
    this.search = '';
    this.page.set(0);
    this.load();
  }

  startCreateFolder(): void {
    this.newFolderName = '';
    this.creatingFolder.set(true);
  }

  cancelCreateFolder(): void {
    this.creatingFolder.set(false);
  }

  confirmCreateFolder(): void {
    const name = this.newFolderName.trim();
    if (!name) {
      return;
    }
    this.savingFolder.set(true);
    this.resourceService.createFolder({ ownerId: this.ownerId, parentId: this.currentParentId, name }).subscribe({
      next: () => {
        this.savingFolder.set(false);
        this.creatingFolder.set(false);
        this.load();
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.savingFolder.set(false);
      }
    });
  }

  triggerFileSelect(): void {
    this.fileInput()?.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    this.error.set('');
    if (!isAllowedFileType(file, ALLOWED_TYPES)) {
      this.error.set(this.i18n.translate('resources.unsupportedFileType'));
      return;
    }
    if (exceedsMaxSize(file, MAX_FILE_SIZE_BYTES)) {
      this.error.set(this.i18n.translate('resources.fileTooLarge'));
      return;
    }

    this.uploading.set(true);
    this.resourceService.uploadFile(this.ownerId, this.currentParentId, file).subscribe({
      next: () => {
        this.uploading.set(false);
        this.load();
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.uploading.set(false);
      }
    });
  }

  startRename(item: ResourceItem): void {
    this.renamingId.set(item.id);
    this.renameDraft = item.name;
  }

  cancelRename(): void {
    this.renamingId.set(null);
  }

  confirmRename(item: ResourceItem): void {
    const name = this.renameDraft.trim();
    if (!name) {
      return;
    }
    this.resourceService.rename(this.ownerId, item.id, { name }).subscribe({
      next: () => {
        this.renamingId.set(null);
        this.load();
      },
      error: (err) => this.error.set(extractErrorMessage(err))
    });
  }

  deleteItem(item: ResourceItem): void {
    const message = item.itemType === 'FOLDER'
      ? this.i18n.translate('resources.deleteFolderConfirm')
      : this.i18n.translate('resources.deleteFileConfirm', { name: item.name });
    if (!confirm(message)) {
      return;
    }
    this.resourceService.delete(this.ownerId, item.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(extractErrorMessage(err))
    });
  }

  formatSize(bytes: number | null): string {
    if (bytes == null) {
      return '';
    }
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  iconFor(item: ResourceItem): string {
    if (item.itemType === 'FOLDER') {
      return 'folder';
    }
    if (item.contentType?.startsWith('image/')) {
      return 'image-file';
    }
    if (item.contentType?.startsWith('video/')) {
      return 'video-file';
    }
    return 'document-file';
  }

  isPreviewable(item: ResourceItem): boolean {
    return item.itemType === 'FILE' && (item.contentType === 'application/pdf' || (item.contentType?.startsWith('image/') ?? false));
  }
}
