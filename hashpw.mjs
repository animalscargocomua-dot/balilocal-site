const pw = process.argv[2];
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256));
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
console.log(`pbkdf2$100000$${hex(salt)}$${hex(bits)}`);
