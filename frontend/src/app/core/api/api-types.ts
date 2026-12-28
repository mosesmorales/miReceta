import type { paths } from './schema';

export type ApiMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** Paths of the contract that answer to a method. */
export type ApiPath<M extends ApiMethod> = {
  [P in keyof paths]: paths[P] extends Record<M, { responses: unknown }> ? P : never;
}[keyof paths];

export type Operation<P extends keyof paths, M extends ApiMethod> =
  paths[P] extends Record<M, infer Op> ? Op : never;

type JsonOf<R> = R extends { content: { 'application/json': infer Body } } ? Body : null;

/** Body of the successful responses of an operation. A 204 is always null. */
export type SuccessBody<Op> = Op extends { responses: infer R }
  ? {
      [Status in keyof R]: Status extends 200 | 201 | 202
        ? JsonOf<R[Status]>
        : Status extends 204
          ? null
          : never;
    }[keyof R]
  : never;

type PathOption<Op> = Op extends { parameters: { path: infer Params extends object } }
  ? { path: Params }
  : { path?: undefined };

type QueryOption<Op> = Op extends { parameters: { query: infer Query extends object } }
  ? { query: Query }
  : Op extends { parameters: { query?: infer Query extends object } }
    ? { query?: Query }
    : { query?: undefined };

type ContentBody<Content> = Content extends { 'application/json': infer Body }
  ? Body
  : Content extends { 'multipart/form-data': unknown }
    ? FormData
    : never;

type BodyOption<Op> = Op extends { requestBody: { content: infer Content } }
  ? { body: ContentBody<Content> }
  : Op extends { requestBody?: { content: infer Content } }
    ? { body?: ContentBody<Content> }
    : { body?: undefined };

export type ReadOptions<Op> = PathOption<Op> & QueryOption<Op>;
export type RequestOptions<Op> = ReadOptions<Op> & BodyOption<Op>;

/** Makes the options argument optional only when the contract requires nothing in it. */
export type OptionsArgs<Options> = object extends Options
  ? [options?: Options]
  : [options: Options];
