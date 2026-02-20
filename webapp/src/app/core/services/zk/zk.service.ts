import { Injectable } from '@angular/core';

import { compile, createFileManager } from "@noir-lang/noir_wasm";
import { UltraHonkBackend } from "@aztec/bb.js";
import { Noir } from "@noir-lang/noir_js";
import initNoirC from "@noir-lang/noirc_abi";
import initACVM from "@noir-lang/acvm_js";
// import acvm from "@noir-lang/acvm_js/web/acvm_js_bg.wasm";
// import noirc from "@noir-lang/noirc_abi/web/noirc_abi_wasm_bg.wasm";

@Injectable({
  providedIn: 'root',
})
export class ZkService {
  noir?: Noir;
  backend?: UltraHonkBackend;

  async init(): Promise<void> {
    await Promise.all([initACVM(fetch("/wasm/acvm_js_bg.wasm")), initNoirC(fetch("/wasm/noirc_abi_wasm_bg.wasm"))]);
    const circuit = await fetch("/validator_circuit.json")
      .then(r => r.json())
    this.noir = new Noir(circuit);
    this.backend = new UltraHonkBackend(circuit.bytecode);
  }
}
