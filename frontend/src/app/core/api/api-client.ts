import { HttpClient, HttpResourceRef, httpResource } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiQuery, apiUrl } from './api-request';
import type {
  ApiMethod,
  ApiPath,
  Operation,
  OptionsArgs,
  ReadOptions,
  RequestOptions,
  SuccessBody,
} from './api-types';

interface AnyOptions {
  path?: object;
  query?: object;
  body?: unknown;
}

/**
 * Calls the API with the paths and types of the contract. Rejects with an ApiError.
 *
 *     await api.put('/recipes/{recipe}/favorite', { path: { recipe }, body: { is_favorite: true } });
 *
 * To load data into a page, use `apiResource`.
 */
@Service()
export class ApiClient {
  private readonly http = inject(HttpClient);

  get<P extends ApiPath<'get'>>(
    path: P,
    ...[options]: OptionsArgs<RequestOptions<Operation<P, 'get'>>>
  ): Promise<SuccessBody<Operation<P, 'get'>>> {
    return this.send('get', path, options);
  }

  post<P extends ApiPath<'post'>>(
    path: P,
    ...[options]: OptionsArgs<RequestOptions<Operation<P, 'post'>>>
  ): Promise<SuccessBody<Operation<P, 'post'>>> {
    return this.send('post', path, options);
  }

  put<P extends ApiPath<'put'>>(
    path: P,
    ...[options]: OptionsArgs<RequestOptions<Operation<P, 'put'>>>
  ): Promise<SuccessBody<Operation<P, 'put'>>> {
    return this.send('put', path, options);
  }

  patch<P extends ApiPath<'patch'>>(
    path: P,
    ...[options]: OptionsArgs<RequestOptions<Operation<P, 'patch'>>>
  ): Promise<SuccessBody<Operation<P, 'patch'>>> {
    return this.send('patch', path, options);
  }

  delete<P extends ApiPath<'delete'>>(
    path: P,
    ...[options]: OptionsArgs<RequestOptions<Operation<P, 'delete'>>>
  ): Promise<SuccessBody<Operation<P, 'delete'>>> {
    return this.send('delete', path, options);
  }

  private send<T>(method: ApiMethod, path: string, options: AnyOptions = {}): Promise<T> {
    return firstValueFrom(
      this.http.request<T>(method, apiUrl(path, options.path), {
        params: apiQuery(options.query),
        body: options.body,
      }),
    );
  }
}

/**
 * Loads data as a signal and reloads it when the options change. Return undefined to wait.
 *
 *     recipes = apiResource('/recipes', () => ({ query: { search: this.search() } }));
 */
export function apiResource<P extends ApiPath<'get'>>(
  path: P,
  options: () => ReadOptions<Operation<P, 'get'>> | undefined,
): HttpResourceRef<SuccessBody<Operation<P, 'get'>> | undefined> {
  return httpResource<SuccessBody<Operation<P, 'get'>>>(() => {
    const current: AnyOptions | undefined = options();
    return current && { url: apiUrl(path, current.path), params: apiQuery(current.query) };
  });
}
