import { Routes, Router } from '@angular/router';
import {Login} from '../features/login/login';
import {authGuard} from '../core/guards/auth.guard';
import {Protocol} from '../features/protocol/protocol';
import {LevelOverview} from '../features/level-overview/level-overview';
import {NotFound} from '../shared/not-found/not-found';
import {LevelPlay} from '../features/level-play/level-play';
import {Settings} from '../features/settings/settings';
export const routes: Routes = [

  {
    path: 'login',
    component: Login
  },
  {
    path: 'settings',
    component: Settings,
    canActivate: [authGuard],
  },
  {
    path: 'level/:id',
    component: LevelPlay,
    canActivate: [authGuard],
  },
  {
    path: 'protocol',
    component: Protocol,
    canActivate: [authGuard],

  },
  {
    path: 'levels',
    component: LevelOverview,
    canActivate: [authGuard],

  },
  {
    path : '**',
    component : NotFound

  }
];
