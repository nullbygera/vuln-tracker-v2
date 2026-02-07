var express = require('express');
var path = require('path');
var fs = require('fs');
var app = express();
var PORT = 3000;
var DATA_FILE = path.join(__dirname, 'data', 'vulns.json');

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Helper functions mixed into server file ---

function readVulns(callback) {
    fs.readFile(DATA_FILE, 'utf8', function(err, data) {
        if (err) {
            if (err.code === 'ENOENT') {
                callback(null, []);
            } else {
                callback(err, null);
            }
        } else {
            try {
                callback(null, JSON.parse(data));
            } catch (e) {
                callback(e, null);
            }
        }
    });
}

function writeVulns(vulns, callback) {
    fs.writeFile(DATA_FILE, JSON.stringify(vulns, null, 2), 'utf8', function(err) {
        callback(err);
    });
}

function generateId() {
    return 'VULN-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();
}

function formatDate(dateStr) {
    var d = new Date(dateStr);
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
}

function getSeverityWeight(sev) {
    if (sev === 'critical') return 4;
    if (sev === 'high') return 3;
    if (sev === 'medium') return 2;
    if (sev === 'low') return 1;
    return 0;
}

function getStatusLabel(status) {
    if (status === 'open') return 'Open';
    if (status === 'in_progress') return 'In Progress';
    if (status === 'resolved') return 'Resolved';
    if (status === 'false_positive') return 'False Positive';
    return status;
}

// --- PAGE ROUTES ---

app.get('/', function(req, res) {
    readVulns(function(err, vulns) {
        if (err) {
            return res.status(500).send('Error reading data: ' + err.message);
        }

        var totalOpen = 0;
        var totalResolved = 0;
        var bySeverity = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
        var byTarget = {};

        for (var i = 0; i < vulns.length; i++) {
            if (vulns[i].status === 'open' || vulns[i].status === 'in_progress') {
                totalOpen++;
            }
            if (vulns[i].status === 'resolved') {
                totalResolved++;
            }
            if (bySeverity[vulns[i].severity] !== undefined) {
                bySeverity[vulns[i].severity]++;
            }
            if (byTarget[vulns[i].target]) {
                byTarget[vulns[i].target]++;
            } else {
                byTarget[vulns[i].target] = 1;
            }
        }

        // Sort by date desc, take 5
        var sorted = vulns.slice();
        sorted.sort(function(a, b) {
            return new Date(b.createdAt) - new Date(a.createdAt);
        });
        var recent = [];
        for (var j = 0; j < sorted.length && j < 5; j++) {
            recent.push(sorted[j]);
        }

        res.render('dashboard', {
            stats: { total: vulns.length, open: totalOpen, resolved: totalResolved, bySeverity: bySeverity, byTarget: byTarget },
            recentVulns: recent,
            formatDate: formatDate,
            getStatusLabel: getStatusLabel,
            pageTitle: 'Dashboard'
        });
    });
});

app.get('/vulns', function(req, res) {
    readVulns(function(err, vulns) {
        if (err) {
            return res.status(500).send('Error reading data: ' + err.message);
        }

        var filtered = vulns.slice();

        if (req.query.severity && req.query.severity !== '') {
            var temp = [];
            for (var i = 0; i < filtered.length; i++) {
                if (filtered[i].severity === req.query.severity) {
                    temp.push(filtered[i]);
                }
            }
            filtered = temp;
        }

        if (req.query.status && req.query.status !== '') {
            var temp2 = [];
            for (var i = 0; i < filtered.length; i++) {
                if (filtered[i].status === req.query.status) {
                    temp2.push(filtered[i]);
                }
            }
            filtered = temp2;
        }

        if (req.query.search && req.query.search.trim() !== '') {
            var term = req.query.search.toLowerCase();
            var temp3 = [];
            for (var i = 0; i < filtered.length; i++) {
                if (filtered[i].title.toLowerCase().indexOf(term) !== -1 ||
                    filtered[i].target.toLowerCase().indexOf(term) !== -1 ||
                    filtered[i].description.toLowerCase().indexOf(term) !== -1) {
                    temp3.push(filtered[i]);
                }
            }
            filtered = temp3;
        }

        // Sort by severity weight desc
        filtered.sort(function(a, b) {
            return getSeverityWeight(b.severity) - getSeverityWeight(a.severity);
        });

        // Get unique targets for filter dropdown
        var targets = [];
        for (var i = 0; i < vulns.length; i++) {
            if (targets.indexOf(vulns[i].target) === -1) {
                targets.push(vulns[i].target);
            }
        }

        res.render('vulns', {
            vulns: filtered,
            targets: targets,
            filters: { severity: req.query.severity || '', status: req.query.status || '', search: req.query.search || '' },
            formatDate: formatDate,
            getStatusLabel: getStatusLabel,
            pageTitle: 'Vulnerabilities'
        });
    });
});

app.get('/vulns/:id', function(req, res) {
    readVulns(function(err, vulns) {
        if (err) {
            return res.status(500).send('Error reading data: ' + err.message);
        }
        var found = null;
        for (var i = 0; i < vulns.length; i++) {
            if (vulns[i].id === req.params.id) {
                found = vulns[i];
                break;
            }
        }
        if (!found) {
            return res.status(404).send('Vulnerability not found');
        }
        res.render('detail', {
            vuln: found,
            formatDate: formatDate,
            getStatusLabel: getStatusLabel,
            pageTitle: found.title
        });
    });
});

// --- API ROUTES ---

app.post('/api/vulns', function(req, res) {
    var errors = [];
    if (!req.body.title || req.body.title.trim() === '') errors.push('Title is required');
    if (!req.body.severity || ['critical', 'high', 'medium', 'low', 'info'].indexOf(req.body.severity) === -1) errors.push('Invalid severity');
    if (!req.body.target || req.body.target.trim() === '') errors.push('Target is required');
    if (!req.body.category || req.body.category.trim() === '') errors.push('Category is required');

    if (errors.length > 0) {
        return res.status(400).json({ success: false, errors: errors });
    }

    readVulns(function(err, vulns) {
        if (err) {
            return res.status(500).json({ success: false, errors: ['Error reading data'] });
        }

        var newVuln = {
            id: generateId(),
            title: req.body.title.trim(),
            description: req.body.description ? req.body.description.trim() : '',
            severity: req.body.severity,
            status: 'open',
            target: req.body.target.trim(),
            category: req.body.category.trim(),
            cvss: req.body.cvss ? parseFloat(req.body.cvss) : null,
            stepsToReproduce: req.body.stepsToReproduce ? req.body.stepsToReproduce.trim() : '',
            remediation: req.body.remediation ? req.body.remediation.trim() : '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        vulns.push(newVuln);

        writeVulns(vulns, function(writeErr) {
            if (writeErr) {
                return res.status(500).json({ success: false, errors: ['Error writing data'] });
            }
            res.status(201).json({ success: true, vuln: newVuln });
        });
    });
});

app.put('/api/vulns/:id', function(req, res) {
    readVulns(function(err, vulns) {
        if (err) {
            return res.status(500).json({ success: false, errors: ['Error reading data'] });
        }

        var found = null;
        var foundIndex = -1;
        for (var i = 0; i < vulns.length; i++) {
            if (vulns[i].id === req.params.id) {
                found = vulns[i];
                foundIndex = i;
                break;
            }
        }

        if (!found) {
            return res.status(404).json({ success: false, errors: ['Vulnerability not found'] });
        }

        // Update fields if provided
        if (req.body.title) found.title = req.body.title.trim();
        if (req.body.description !== undefined) found.description = req.body.description.trim();
        if (req.body.severity) found.severity = req.body.severity;
        if (req.body.status) found.status = req.body.status;
        if (req.body.target) found.target = req.body.target.trim();
        if (req.body.category) found.category = req.body.category.trim();
        if (req.body.cvss !== undefined) found.cvss = parseFloat(req.body.cvss);
        if (req.body.stepsToReproduce !== undefined) found.stepsToReproduce = req.body.stepsToReproduce.trim();
        if (req.body.remediation !== undefined) found.remediation = req.body.remediation.trim();
        found.updatedAt = new Date().toISOString();

        vulns[foundIndex] = found;

        writeVulns(vulns, function(writeErr) {
            if (writeErr) {
                return res.status(500).json({ success: false, errors: ['Error writing data'] });
            }
            res.json({ success: true, vuln: found });
        });
    });
});

app.delete('/api/vulns/:id', function(req, res) {
    readVulns(function(err, vulns) {
        if (err) {
            return res.status(500).json({ success: false, errors: ['Error reading data'] });
        }

        var newVulns = [];
        var deleted = false;
        for (var i = 0; i < vulns.length; i++) {
            if (vulns[i].id === req.params.id) {
                deleted = true;
            } else {
                newVulns.push(vulns[i]);
            }
        }

        if (!deleted) {
            return res.status(404).json({ success: false, errors: ['Vulnerability not found'] });
        }

        writeVulns(newVulns, function(writeErr) {
            if (writeErr) {
                return res.status(500).json({ success: false, errors: ['Error writing data'] });
            }
            res.json({ success: true, message: 'Deleted' });
        });
    });
});

app.get('/api/stats', function(req, res) {
    readVulns(function(err, vulns) {
        if (err) {
            return res.status(500).json({ success: false, errors: ['Error reading data'] });
        }
        var bySeverity = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
        var byStatus = { open: 0, in_progress: 0, resolved: 0, false_positive: 0 };
        for (var i = 0; i < vulns.length; i++) {
            if (bySeverity[vulns[i].severity] !== undefined) bySeverity[vulns[i].severity]++;
            if (byStatus[vulns[i].status] !== undefined) byStatus[vulns[i].status]++;
        }
        res.json({ success: true, total: vulns.length, bySeverity: bySeverity, byStatus: byStatus });
    });
});

app.listen(PORT, function() {
    console.log('VulnTracker running on http://localhost:' + PORT);
});
