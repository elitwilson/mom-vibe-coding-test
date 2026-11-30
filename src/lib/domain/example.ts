// This module only demonstrates the plain-TypeScript domain pattern and its
// unit test. Delete it once real domain logic lands.
export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
