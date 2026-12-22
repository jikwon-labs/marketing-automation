export class InputError extends Error {}
export function ensure(value: unknown, message = "입력 내용을 확인해 주세요."): asserts value {
  if (!value) throw new InputError(message);
}
