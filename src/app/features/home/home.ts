import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Logo } from '../../core/logo';
import { Icon } from '../../core/icon';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { defaultRouteFor } from '../../core/role.guard';

interface HomeFeature {
  icon: string;
  titleKey: string;
  descKey: string;
}

interface HomeStep {
  icon: string;
  titleKey: string;
  descKey: string;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, Logo, Icon, TranslatePipe],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly features: HomeFeature[] = [
    { icon: 'catalog', titleKey: 'home.features.catalog.title', descKey: 'home.features.catalog.desc' },
    { icon: 'learning', titleKey: 'home.features.progress.title', descKey: 'home.features.progress.desc' },
    { icon: 'trophy', titleKey: 'home.features.achievements.title', descKey: 'home.features.achievements.desc' },
    { icon: 'community', titleKey: 'home.features.community.title', descKey: 'home.features.community.desc' }
  ];

  readonly steps: HomeStep[] = [
    { icon: 'user', titleKey: 'home.howItWorks.step1.title', descKey: 'home.howItWorks.step1.desc' },
    { icon: 'catalog', titleKey: 'home.howItWorks.step2.title', descKey: 'home.howItWorks.step2.desc' },
    { icon: 'community', titleKey: 'home.howItWorks.step3.title', descKey: 'home.howItWorks.step3.desc' },
    { icon: 'trophy', titleKey: 'home.howItWorks.step4.title', descKey: 'home.howItWorks.step4.desc' }
  ];

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (user) {
      this.router.navigate([defaultRouteFor(user.role)]);
    }
  }
}
