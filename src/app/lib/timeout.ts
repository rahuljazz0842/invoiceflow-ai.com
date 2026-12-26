export class ConnectionTimeoutError extends Error {
  constructor() {
    super(
      "The connection took too long. Check your internet connection and try again.",
    );
    this.name = "ConnectionTimeoutError";
  }
}

export async function withTimeout<T>(
  operation: PromiseLike<T>,
  milliseconds = 20_000,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(operation),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new ConnectionTimeoutError()),
          milliseconds,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
