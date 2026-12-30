// What Vite makes of the lights of the trial (src/trial/picture/web.bin). The tests are checked without its own types.
declare module '*.bin?url&inline' {
  const url: string;
  export default url;
}
