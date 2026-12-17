const dns = require('dns');
const mongoose = require('mongoose');

// Do not queue queries for 10 seconds when the database is down.
// Queries fail at once and the API can return a clear message.
mongoose.set('bufferCommands', false);

const RETRY_MS = 15000;
const FALLBACK_DNS = (process.env.DNS_SERVERS || '1.1.1.1,8.8.8.8')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const uriHost = (uri) => {
    const rest = String(uri || '').replace(/^mongodb(\+srv)?:\/\//, '');
    const authority = rest.split(/[/?#]/)[0];
    const hostPort = authority.includes('@') ? authority.split('@').pop() : authority;
    return hostPort.split(',')[0].replace(/:\d+$/, '');
};

// Node uses its own DNS resolver (c-ares), which can point to a local address
// that refuses requests. Windows can still resolve names, so check the lookup
// and switch to public DNS when the default resolver fails.
const checkDns = async () => {
    const uri = process.env.MONGO_URI || '';
    const host = uriHost(uri);
    if (!host) return;

    const lookup = () => (/^mongodb\+srv:\/\//.test(uri)
        ? dns.promises.resolveSrv(`_mongodb._tcp.${host}`)
        : dns.promises.resolve4(host));

    try {
        await lookup();
        return;
    } catch (err) {
        if (FALLBACK_DNS.length === 0) return;
        const previous = dns.getServers();
        dns.setServers(FALLBACK_DNS);
        try {
            await lookup();
            console.log(`DNS lookup failed with ${previous.join(', ') || 'default DNS'}. Using ${FALLBACK_DNS.join(', ')} instead.`);
        } catch {
            dns.setServers(previous);
            console.error('DNS lookup failed. Check the internet connection and DNS settings.');
        }
    }
};

const logPublicIpHint = async () => {
    if (typeof fetch !== 'function') return;
    try {
        const res = await fetch('https://api.ipify.org', { signal: AbortSignal.timeout(4000) });
        const ip = (await res.text()).trim();
        if (/^[0-9a-fA-F:.]+$/.test(ip)) {
            console.error(`This computer's public IP right now: ${ip}`);
        }
    } catch {
        // The hint is optional.
    }
};

const connectDB = async () => {
    try {
        await checkDns();
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 8000
        });
        console.log('MongoDB connected');
    } catch (err) {
        console.error('MongoDB connection failed:', err.message);
        console.error('The API stays online and retries every 15 seconds.');
        console.error('Fix: add this computer\'s public IP in MongoDB Atlas > Network Access.');
        await logPublicIpHint();
        setTimeout(connectDB, RETRY_MS);
    }
};

module.exports = connectDB;
