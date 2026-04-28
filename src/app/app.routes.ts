import { Routes } from '@angular/router';
import {
  adminOrSuperAdminGuard,
  authGuard,
  eventManagementGuard,
  guestGuard,
  registrationManagementGuard,
  superAdminGuard,
  surveyManagementGuard
} from './auth.guard';
import { AdminCreateComponent } from './components/admin-create/admin-create.component';
import { AdminEditComponent } from './components/admin-edit/admin-edit.component';
import { AdminListComponent } from './components/admin-list/admin-list.component';
import { AdminLayoutComponent } from './components/admin-layout/admin-layout.component';
import { AuthPageComponent } from './components/auth-page/auth-page.component';
import { ElectionCreateComponent } from './components/election-create/election-create.component';
import { ElectionEditComponent } from './components/election-edit/election-edit.component';
import { ElectionListComponent } from './components/election-list/election-list.component';
import { ElectionVoteComponent } from './components/election-vote/election-vote.component';
import { EventCreateComponent } from './components/event-create/event-create.component';
import { EventCatalogComponent } from './components/event-catalog/event-catalog.component';
import { EventDetailsPageComponent } from './components/event-details-page/event-details-page.component';
import { EventEditComponent } from './components/event-edit/event-edit.component';
import { EventListComponent } from './components/event-list/event-list.component';
import { MyRegistrationsComponent } from './components/my-registrations/my-registrations.component';
import { ProfilePageComponent } from './components/profile-page/profile-page.component';
import { RegistrationListComponent } from './components/registration-list/registration-list.component';
import { SurveyCreateComponent } from './components/survey-create/survey-create.component';
import { SurveyEditComponent } from './components/survey-edit/survey-edit.component';
import { SurveyListComponent } from './components/survey-list/survey-list.component';
import { SurveyVoteComponent } from './components/survey-vote/survey-vote.component';
import { UserCreateComponent } from './components/user-create/user-create.component';
import { UserEditComponent } from './components/user-edit/user-edit.component';
import { UserListComponent } from './components/user-list/user-list.component';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'auth'
  },
  {
    path: 'evenements/:id',
    component: EventDetailsPageComponent
  },
  {
    path: 'auth',
    component: AuthPageComponent,
    canActivate: [guestGuard]
  },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'events',
        component: EventListComponent,
        canActivate: [eventManagementGuard]
      },
      {
        path: 'event-catalog',
        component: EventCatalogComponent
      },
      {
        path: 'events/create',
        component: EventCreateComponent,
        canActivate: [eventManagementGuard]
      },
      {
        path: 'events/:id/edit',
        component: EventEditComponent,
        canActivate: [eventManagementGuard]
      },
      {
        path: 'surveys',
        component: SurveyListComponent,
        canActivate: [surveyManagementGuard]
      },
      {
        path: 'surveys/vote',
        component: SurveyVoteComponent
      },
      {
        path: 'surveys/create',
        component: SurveyCreateComponent,
        canActivate: [surveyManagementGuard]
      },
      {
        path: 'surveys/:id/edit',
        component: SurveyEditComponent,
        canActivate: [surveyManagementGuard]
      },
      {
        path: 'admins',
        component: AdminListComponent,
        canActivate: [superAdminGuard]
      },
      {
        path: 'admins/create',
        component: AdminCreateComponent,
        canActivate: [superAdminGuard]
      },
      {
        path: 'admins/:id/edit',
        component: AdminEditComponent,
        canActivate: [superAdminGuard]
      },
      {
        path: 'users',
        component: UserListComponent,
        canActivate: [adminOrSuperAdminGuard]
      },
      {
        path: 'users/create',
        component: UserCreateComponent,
        canActivate: [adminOrSuperAdminGuard]
      },
      {
        path: 'users/:id/edit',
        component: UserEditComponent,
        canActivate: [adminOrSuperAdminGuard]
      },
      {
        path: 'profile',
        component: ProfilePageComponent
      },
      {
        path: 'my-registrations',
        component: MyRegistrationsComponent
      },
      {
        path: 'registrations',
        component: RegistrationListComponent,
        canActivate: [registrationManagementGuard]
      },
      {
        path: 'elections',
        component: ElectionListComponent,
        canActivate: [adminOrSuperAdminGuard]
      },
      {
        path: 'elections/vote',
        component: ElectionVoteComponent
      },
      {
        path: 'elections/create',
        component: ElectionCreateComponent,
        canActivate: [adminOrSuperAdminGuard]
      },
      {
        path: 'elections/:id/edit',
        component: ElectionEditComponent,
        canActivate: [adminOrSuperAdminGuard]
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'auth'
  }
];
