var fs = require('fs');
var path = require('path');

var DATA_FILE = path.join(__dirname, 'data', 'vulns.json');

function generateId() {
    return 'VULN-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();
}

var sampleVulns = [
    {
        id: generateId(),
        title: 'SQL Injection in login endpoint',
        description: 'The /api/login endpoint is vulnerable to SQL injection via the username parameter. An attacker can bypass authentication by injecting malicious SQL.',
        severity: 'critical',
        status: 'open',
        target: 'api.example.com',
        category: 'Injection',
        cvss: 9.8,
        stepsToReproduce: '1. Navigate to /api/login\n2. Enter username: admin\' OR 1=1--\n3. Observe successful login without valid credentials',
        remediation: 'Use parameterized queries or prepared statements. Implement input validation.',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    {
        id: generateId(),
        title: 'Stored XSS in user profile bio',
        description: 'User profile bio field does not sanitize HTML input, allowing stored XSS attacks that execute when other users view the profile.',
        severity: 'high',
        status: 'in_progress',
        target: 'app.example.com',
        category: 'XSS',
        cvss: 7.5,
        stepsToReproduce: '1. Edit profile bio\n2. Enter: <script>alert(document.cookie)</script>\n3. Save profile\n4. View profile from another account',
        remediation: 'Implement output encoding. Use Content-Security-Policy headers. Sanitize HTML input with a whitelist approach.',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 1).toISOString()
    },
    {
        id: generateId(),
        title: 'IDOR in document download',
        description: 'The /api/documents/:id endpoint does not verify ownership. Any authenticated user can download documents belonging to other users by changing the ID parameter.',
        severity: 'high',
        status: 'open',
        target: 'api.example.com',
        category: 'Broken Access Control',
        cvss: 7.2,
        stepsToReproduce: '1. Login as user A\n2. Upload a document, note the ID\n3. Login as user B\n4. Request GET /api/documents/{id_from_step_2}\n5. Document downloads successfully',
        remediation: 'Implement proper authorization checks. Verify the requesting user owns the resource before serving it.',
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 3).toISOString()
    },
    {
        id: generateId(),
        title: 'Weak password policy',
        description: 'The application accepts passwords as short as 4 characters with no complexity requirements. No brute-force protection is in place.',
        severity: 'medium',
        status: 'open',
        target: 'app.example.com',
        category: 'Authentication',
        cvss: 5.3,
        stepsToReproduce: '1. Register a new account\n2. Set password to "1234"\n3. Registration succeeds without warnings',
        remediation: 'Enforce minimum 12 characters, require complexity. Implement account lockout after failed attempts. Add rate limiting.',
        createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 7).toISOString()
    },
    {
        id: generateId(),
        title: 'Missing rate limiting on API',
        description: 'No rate limiting on any API endpoints. An attacker could perform brute-force attacks or cause denial of service.',
        severity: 'medium',
        status: 'resolved',
        target: 'api.example.com',
        category: 'Security Misconfiguration',
        cvss: 5.9,
        stepsToReproduce: '1. Use a tool like ab or wrk\n2. Send 10000 requests to /api/login\n3. All requests are processed without throttling',
        remediation: 'Implement rate limiting using express-rate-limit or similar middleware. Set appropriate limits per endpoint.',
        createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 1).toISOString()
    },
    {
        id: generateId(),
        title: 'Sensitive data in error responses',
        description: 'Stack traces and internal paths are exposed in error responses when the API returns 500 errors.',
        severity: 'low',
        status: 'open',
        target: 'api.example.com',
        category: 'Information Disclosure',
        cvss: 3.7,
        stepsToReproduce: '1. Send a malformed request to /api/users\n2. Observe the 500 response contains full stack trace with file paths',
        remediation: 'Implement custom error handler that returns generic error messages in production. Log detailed errors server-side only.',
        createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 10).toISOString()
    },
    {
        id: generateId(),
        title: 'CSRF on password change',
        description: 'The password change endpoint does not validate CSRF tokens, allowing an attacker to change a victim\'s password via a crafted page.',
        severity: 'high',
        status: 'open',
        target: 'app.example.com',
        category: 'CSRF',
        cvss: 8.0,
        stepsToReproduce: '1. Create an HTML page with a form that POSTs to /account/change-password\n2. Host the page on attacker.com\n3. Trick an authenticated user into visiting the page\n4. Password is changed without user consent',
        remediation: 'Implement CSRF tokens on all state-changing operations. Use SameSite cookie attribute.',
        createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 1).toISOString()
    },
    {
        id: generateId(),
        title: 'Open redirect in OAuth callback',
        description: 'The OAuth callback redirect_uri parameter is not validated, allowing attackers to redirect users to malicious sites after authentication.',
        severity: 'medium',
        status: 'false_positive',
        target: 'auth.example.com',
        category: 'Open Redirect',
        cvss: 4.7,
        stepsToReproduce: '1. Start OAuth flow with redirect_uri=https://evil.com\n2. Complete authentication\n3. User is redirected to evil.com with the auth code',
        remediation: 'Whitelist allowed redirect URIs. Validate redirect_uri against registered application URIs.',
        createdAt: new Date(Date.now() - 86400000 * 20).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 4).toISOString()
    },
    {
        id: generateId(),
        title: 'Outdated TLS configuration',
        description: 'Server supports TLS 1.0 and 1.1 which are deprecated. Several weak cipher suites are enabled.',
        severity: 'low',
        status: 'resolved',
        target: 'api.example.com',
        category: 'Cryptographic Failures',
        cvss: 3.1,
        stepsToReproduce: '1. Run: nmap --script ssl-enum-ciphers -p 443 api.example.com\n2. Observe TLS 1.0 and 1.1 are supported\n3. Note weak cipher suites in output',
        remediation: 'Disable TLS 1.0 and 1.1. Only allow TLS 1.2+ with strong cipher suites.',
        createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 5).toISOString()
    },
    {
        id: generateId(),
        title: 'JWT secret is hardcoded',
        description: 'The JWT signing secret is hardcoded as "supersecret123" in the source code. An attacker with access to the code can forge valid tokens.',
        severity: 'critical',
        status: 'in_progress',
        target: 'api.example.com',
        category: 'Cryptographic Failures',
        cvss: 9.1,
        stepsToReproduce: '1. Examine source code in /src/auth/jwt.js\n2. Find hardcoded secret: "supersecret123"\n3. Use jwt.io to forge a valid admin token\n4. Access admin endpoints with forged token',
        remediation: 'Move JWT secret to environment variables. Use a strong, randomly generated secret. Rotate secrets periodically.',
        createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 0.5).toISOString()
    }
];

// Ensure data directory exists
var dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

fs.writeFileSync(DATA_FILE, JSON.stringify(sampleVulns, null, 2));
console.log('Seeded ' + sampleVulns.length + ' vulnerabilities to ' + DATA_FILE);
