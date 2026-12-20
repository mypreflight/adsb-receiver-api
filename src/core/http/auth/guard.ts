import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { Observable } from 'rxjs';

abstract class AbstractGuard implements CanActivate {
  protected constructor(private authTokens: (string | undefined)[]) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (token === undefined) {
      throw new UnauthorizedException();
    }

    return this.isTokenValid(token);
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];

    return type === 'Bearer' ? token : undefined;
  }

  isTokenValid(token: string): boolean {
    return this.authTokens.some(
      (authToken) => authToken !== undefined && authToken === token,
    );
  }
}

@Injectable()
export class ClientGuard extends AbstractGuard {
  constructor(configService: ConfigService) {
    super([configService.get<string>('CLIENT_TOKEN')]);
  }
}

@Injectable()
export class AdminGuard extends AbstractGuard {
  constructor(configService: ConfigService) {
    super([configService.get<string>('ADMIN_TOKEN')]);
  }
}

/**
 * Reading positions takes the platform's token, never the Transponder's: the
 * client token ships inside every installed Transponder, so it proves nothing.
 */
@Injectable()
export class ReaderGuard extends AbstractGuard {
  constructor(configService: ConfigService) {
    super([
      configService.get<string>('READER_TOKEN'),
      configService.get<string>('ADMIN_TOKEN'),
    ]);
  }
}
