// example of Bun.$`` type function call and outputs of Bun.$
function greet(strings: any, ...values: any): any {
  console.log(strings);
  console.log(values);
}
const name = "Alice";
greet`Hello ${name}`;

const result = await Bun.$`pwd`;

console.log(result);
console.log(result.stdout);
console.log(result.stdout.toString());
console.log(result.stderr.toString());
console.log(result.exitCode);
