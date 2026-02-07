// Client-side JavaScript - all global functions, no structure

function showToast(message, type) {
    var container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    var toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(function() {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(60px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(function() { toast.remove(); }, 300);
    }, 3000);
}

function openModal(id) {
    var modal = document.getElementById(id);
    if (modal) modal.classList.add('visible');
}

function closeModal(id) {
    var modal = document.getElementById(id);
    if (modal) modal.classList.remove('visible');
}

function submitNewVuln(event) {
    event.preventDefault();
    var form = document.getElementById('create-form');
    var data = {};
    var inputs = form.querySelectorAll('input, select, textarea');
    for (var i = 0; i < inputs.length; i++) {
        if (inputs[i].name) {
            data[inputs[i].name] = inputs[i].value;
        }
    }

    var xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/vulns');
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onload = function() {
        var response = JSON.parse(xhr.responseText);
        if (xhr.status === 201 && response.success) {
            showToast('Vulnerability created: ' + response.vuln.title, 'success');
            closeModal('create-modal');
            setTimeout(function() { location.reload(); }, 800);
        } else {
            var errorMsg = response.errors ? response.errors.join(', ') : 'Unknown error';
            showToast('Error: ' + errorMsg, 'error');
        }
    };
    xhr.onerror = function() {
        showToast('Network error', 'error');
    };
    xhr.send(JSON.stringify(data));
    return false;
}

function updateStatus(vulnId, newStatus) {
    var xhr = new XMLHttpRequest();
    xhr.open('PUT', '/api/vulns/' + vulnId);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onload = function() {
        var response = JSON.parse(xhr.responseText);
        if (response.success) {
            showToast('Status updated to: ' + newStatus, 'success');
            setTimeout(function() { location.reload(); }, 600);
        } else {
            showToast('Error updating status', 'error');
        }
    };
    xhr.onerror = function() {
        showToast('Network error', 'error');
    };
    xhr.send(JSON.stringify({ status: newStatus }));
}

function deleteVuln(vulnId, title) {
    if (!confirm('Delete "' + title + '"? This cannot be undone.')) {
        return;
    }
    var xhr = new XMLHttpRequest();
    xhr.open('DELETE', '/api/vulns/' + vulnId);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.onload = function() {
        var response = JSON.parse(xhr.responseText);
        if (response.success) {
            showToast('Deleted: ' + title, 'success');
            setTimeout(function() { window.location.href = '/vulns'; }, 600);
        } else {
            showToast('Error deleting', 'error');
        }
    };
    xhr.onerror = function() {
        showToast('Network error', 'error');
    };
    xhr.send();
}

// Close modals on overlay click and Escape key
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal-overlay') && e.target.classList.contains('visible')) {
        e.target.classList.remove('visible');
    }
});
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        var modals = document.querySelectorAll('.modal-overlay.visible');
        for (var i = 0; i < modals.length; i++) {
            modals[i].classList.remove('visible');
        }
    }
});
