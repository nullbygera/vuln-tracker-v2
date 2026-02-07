var http = require('http');
var fs = require('fs');
var path = require('path');
var DATA_FILE = path.join(__dirname, 'data', 'vulns.json');
var BACKUP_FILE = path.join(__dirname, 'data', 'vulns.backup.json');
var BASE = 'http://localhost:3000';

var passed = 0;
var failed = 0;
var total = 0;

function assert(condition, testName) {
    total++;
    if (condition) {
        passed++;
        console.log('  ✅ ' + testName);
    } else {
        failed++;
        console.log('  ❌ ' + testName);
    }
}

function request(method, urlPath, body, callback) {
    var options = {
        hostname: 'localhost',
        port: 3000,
        path: urlPath,
        method: method,
        headers: { 'Content-Type': 'application/json' }
    };

    var req = http.request(options, function(res) {
        var data = '';
        res.on('data', function(chunk) { data += chunk; });
        res.on('end', function() {
            var parsed = null;
            try { parsed = JSON.parse(data); } catch (e) { parsed = data; }
            callback(null, res.statusCode, parsed);
        });
    });

    req.on('error', function(err) { callback(err); });
    if (body) req.write(JSON.stringify(body));
    req.end();
}

function requestGet(urlPath, callback) {
    http.get(BASE + urlPath, function(res) {
        var data = '';
        res.on('data', function(chunk) { data += chunk; });
        res.on('end', function() { callback(null, res.statusCode, data); });
    }).on('error', function(err) { callback(err); });
}

function runTests() {
    console.log('\n🔍 VulnTracker Test Suite\n');

    // Backup data
    if (fs.existsSync(DATA_FILE)) {
        fs.copyFileSync(DATA_FILE, BACKUP_FILE);
    }

    console.log('--- Page Routes ---');

    requestGet('/', function(err, status, body) {
        assert(!err && status === 200, 'GET / returns 200');
        assert(typeof body === 'string' && body.indexOf('Dashboard') !== -1, 'GET / contains Dashboard');

        requestGet('/vulns', function(err2, status2, body2) {
            assert(!err2 && status2 === 200, 'GET /vulns returns 200');
            assert(typeof body2 === 'string' && body2.indexOf('Vulnerabilities') !== -1, 'GET /vulns contains title');

            requestGet('/vulns?severity=critical', function(err3, status3, body3) {
                assert(!err3 && status3 === 200, 'GET /vulns?severity=critical returns 200');

                requestGet('/vulns?search=SQL', function(err4, status4, body4) {
                    assert(!err4 && status4 === 200, 'GET /vulns?search=SQL returns 200');

                    console.log('\n--- API: Create ---');
                    testApiCreate();
                });
            });
        });
    });
}

function testApiCreate() {
    // Test validation
    request('POST', '/api/vulns', {}, function(err, status, body) {
        assert(status === 400, 'POST /api/vulns with empty body returns 400');
        assert(body.errors && body.errors.length > 0, 'POST /api/vulns returns validation errors');

        // Test valid create
        var newVuln = {
            title: 'Test Vulnerability XYZ',
            description: 'Test description',
            severity: 'high',
            target: 'test.example.com',
            category: 'Injection',
            cvss: 7.5,
            stepsToReproduce: 'Step 1\nStep 2',
            remediation: 'Fix it'
        };

        request('POST', '/api/vulns', newVuln, function(err2, status2, body2) {
            assert(status2 === 201, 'POST /api/vulns with valid data returns 201');
            assert(body2.success === true, 'POST /api/vulns returns success: true');
            assert(body2.vuln && body2.vuln.id, 'POST /api/vulns returns vuln with id');
            assert(body2.vuln.status === 'open', 'New vuln has status open');
            assert(body2.vuln.title === 'Test Vulnerability XYZ', 'New vuln has correct title');

            var createdId = body2.vuln.id;

            console.log('\n--- API: Read Detail ---');

            requestGet('/vulns/' + createdId, function(err3, status3, body3) {
                assert(status3 === 200, 'GET /vulns/:id returns 200 for existing vuln');
                assert(body3.indexOf('Test Vulnerability XYZ') !== -1, 'Detail page shows vuln title');

                requestGet('/vulns/NONEXISTENT', function(err4, status4) {
                    assert(status4 === 404, 'GET /vulns/:id returns 404 for missing vuln');

                    console.log('\n--- API: Update ---');
                    testApiUpdate(createdId);
                });
            });
        });
    });
}

function testApiUpdate(vulnId) {
    request('PUT', '/api/vulns/' + vulnId, { status: 'resolved', title: 'Updated Title' }, function(err, status, body) {
        assert(status === 200, 'PUT /api/vulns/:id returns 200');
        assert(body.success === true, 'PUT returns success: true');
        assert(body.vuln.status === 'resolved', 'Vuln status updated to resolved');
        assert(body.vuln.title === 'Updated Title', 'Vuln title updated');

        request('PUT', '/api/vulns/NONEXISTENT', { status: 'resolved' }, function(err2, status2) {
            assert(status2 === 404, 'PUT /api/vulns/:id returns 404 for missing vuln');

            console.log('\n--- API: Delete ---');
            testApiDelete(vulnId);
        });
    });
}

function testApiDelete(vulnId) {
    request('DELETE', '/api/vulns/' + vulnId, null, function(err, status, body) {
        assert(status === 200, 'DELETE /api/vulns/:id returns 200');
        assert(body.success === true, 'DELETE returns success: true');

        request('DELETE', '/api/vulns/' + vulnId, null, function(err2, status2) {
            assert(status2 === 404, 'DELETE /api/vulns/:id returns 404 for already deleted');

            console.log('\n--- API: Stats ---');
            testApiStats();
        });
    });
}

function testApiStats() {
    request('GET', '/api/stats', null, function(err, status, body) {
        assert(status === 200, 'GET /api/stats returns 200');
        assert(body.success === true, 'Stats returns success: true');
        assert(typeof body.total === 'number', 'Stats has total count');
        assert(body.bySeverity && typeof body.bySeverity.critical === 'number', 'Stats has bySeverity breakdown');
        assert(body.byStatus && typeof body.byStatus.open === 'number', 'Stats has byStatus breakdown');

        finishTests();
    });
}

function finishTests() {
    // Restore backup
    if (fs.existsSync(BACKUP_FILE)) {
        fs.copyFileSync(BACKUP_FILE, DATA_FILE);
        fs.unlinkSync(BACKUP_FILE);
    }

    console.log('\n══════════════════════════════');
    console.log('Results: ' + passed + '/' + total + ' passed, ' + failed + ' failed');
    console.log('══════════════════════════════\n');

    if (failed > 0) {
        process.exit(1);
    } else {
        process.exit(0);
    }
}

runTests();
