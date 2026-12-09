import {Component, inject} from '@angular/core';
import {UserService} from '../../core/service/user-service';
import {Router, RouterLink} from '@angular/router';
import {MatIcon} from '@angular/material/icon';
import {Location} from '@angular/common';

@Component({
  selector: 'app-navbar',
  imports: [
    RouterLink,
    MatIcon,
  ],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar {

  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private location = inject(Location);

  readonly userName = this.userService.currentUserName;

  isLoggedIn(): boolean{
    return this.userService.currentUserId() !== null;
  }

   isProtocolActive(): boolean{
    return this.router.url === '/protocol';
  }

  isSettingsActive(): boolean {
    return this.router.url === '/settings';
  }

  navigateProtocol(): void {
    if(this.isProtocolActive()){
      this.router.navigate(['/levels']);
    }
    else{
      this.router.navigate(['/protocol']);
    }
  }

  onAuthButtonClick(): void {
    if(this.isLoggedIn()){
      this.userService.logout();
      this.router.navigate(['/login']);
    }
    else{
      this.router.navigate(['/login']);
    }

  }

  onSettings(): void{
    if(this.isSettingsActive()){
      this.location.back();
    }
    else{
      this.router.navigate(['/settings']);
    }
  }
}
