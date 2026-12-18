import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { ApiModeService } from '../services/api-mode.service';
import { MockBackendService } from './mock-backend.service';

export const mockBackendInterceptor: HttpInterceptorFn = (req, next) =>
  inject(ApiModeService).useMock() && req.url.startsWith(environment.url) ? inject(MockBackendService).handle(req) : next(req);
