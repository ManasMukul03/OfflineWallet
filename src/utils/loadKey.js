import fs from "fs";
import path from "path";

//  Keys live in .pem files locally, but those files are
//  gitignored and do not exist on a host like Render -
//  there the key is supplied as an environment variable.
export const loadKey = (envVar, file) => {

    const fromEnv = process.env[envVar];

    if (fromEnv) {
        //  a key pasted as a single line keeps literal \n
        return fromEnv.replace(/\n/g, "\n");
    }

    const full = path.join(process.cwd(), file);

    if (!fs.existsSync(full)) {
        throw new Error(
            `No key found. Set ${envVar} or provide ${file}`
        );
    }

    return fs.readFileSync(full, "utf8");
};
