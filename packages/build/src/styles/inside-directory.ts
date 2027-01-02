// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import { realpathSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";

const beneath = (step: string): boolean =>
  step !== "" && step !== ".." && !step.startsWith(`..${sep}`) && !isAbsolute(step);

/**
 * Whether a file lies inside a directory: by how its path is written first, so that one written
 * outside is never looked for, and then by where it really leads, links followed. A file that is
 * not there, written inside, is inside. What a stylesheet names is copied into the public build,
 * so one that leads out of its assembly's directory would publish whatever it names.
 */
export function insideDirectory(directory: string, file: string): boolean {
  if (!beneath(relative(resolve(directory), resolve(file)))) return false;
  let real: string;
  try {
    real = realpathSync(file);
  } catch {
    return true;
  }
  return beneath(relative(realpathSync(directory), real));
}
