import { Code, ConnectError } from '@connectrpc/connect';

/** Typed failures for the EPCI mock API (spec §7.2). Screens switch on these, never on messages. */
export class EpciNotFoundError extends Error {
	readonly kind = 'not_found';
}

export class EpciConflictError extends Error {
	readonly kind = 'conflict';
}

export class EpciValidationError extends Error {
	readonly kind = 'invalid';
}

export class EpciForbiddenError extends Error {
	readonly kind = 'forbidden';
}

export type EpciError = EpciNotFoundError | EpciConflictError | EpciValidationError | EpciForbiddenError;

export function throwEpciError(error: unknown): never {
	if (error instanceof ConnectError) {
		if (error.code === Code.NotFound) throw new EpciNotFoundError(error.message);
		if (error.code === Code.Aborted || error.code === Code.FailedPrecondition || error.code === Code.AlreadyExists) {
			throw new EpciConflictError(error.message);
		}
		if (error.code === Code.InvalidArgument) throw new EpciValidationError(error.message);
		if (error.code === Code.PermissionDenied || error.code === Code.Unauthenticated) {
			throw new EpciForbiddenError(error.message);
		}
	}
	throw error;
}
