/// <reference types="vite/client" />

declare module 'utif' {
  export interface IFD {
    width: number;
    height: number;
    data: Uint8Array;
    isLE?: boolean;
    t256?: number[];
    t257?: number[];
    [tag: string]: unknown;
  }
  export function decode(buff: ArrayBuffer): IFD[];
  export function decodeImage(buff: ArrayBuffer, img: IFD, ifds?: IFD[]): void;
  export function toRGBA8(out: IFD): Uint8Array;
}

declare module 'heic2any' {
  function heic2any(options: {
    blob: Blob;
    multiple?: boolean;
    toType?: string;
    quality?: number;
    gifInterval?: number;
  }): Promise<Blob | Blob[]>;
  export default heic2any;
}
