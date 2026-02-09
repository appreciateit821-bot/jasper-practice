/* ==============================================
   WELLMOMENT — Time-Off Club
   Application Logic
   ============================================== */

(function () {
    'use strict';

    // ── State ────────────────────────────────────
    const DEFAULT_STATE = {
        member: null,
        reservation: null,
        checkedIn: false,
        sessions: [],
        guestPasses: 0
    };

    let state = loadState();

    function loadState() {
        try {
            const raw = localStorage.getItem('wellmoment_state');
            return raw ? Object.assign({}, DEFAULT_STATE, JSON.parse(raw)) : Object.assign({}, DEFAULT_STATE);
        } catch {
            return Object.assign({}, DEFAULT_STATE);
        }
    }

    function saveState() {
        localStorage.setItem('wellmoment_state', JSON.stringify(state));
    }

    // ── Helpers ──────────────────────────────────
    function $(sel) { return document.querySelector(sel); }
    function $$(sel) { return document.querySelectorAll(sel); }

    function showToast(msg) {
        const el = $('#toast');
        $('#toast-message').textContent = msg;
        el.classList.add('visible');
        setTimeout(() => el.classList.remove('visible'), 3000);
    }

    function generateId() {
        return 'WM-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    function getNextSessionDate(dayOfWeek, hour) {
        const now = new Date();
        const d = new Date(now);
        const targetDay = dayOfWeek; // 0=Sun, 3=Wed
        let diff = targetDay - d.getDay();
        if (diff < 0 || (diff === 0 && d.getHours() >= hour + 2)) diff += 7;
        d.setDate(d.getDate() + diff);
        d.setHours(hour, 0, 0, 0);
        return d;
    }

    function formatDate(d) {
        const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        return d.toLocaleDateString('en-US', opts);
    }

    function formatTime(d) {
        return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }

    function isSessionActive(reservation) {
        if (!reservation) return false;
        const now = new Date();
        const sessionDay = reservation.session === 'wednesday' ? 3 : 0;
        const sessionHour = reservation.session === 'wednesday' ? 20 : 15;
        const sessionDate = getNextSessionDate(sessionDay, sessionHour);
        const windowStart = new Date(sessionDate.getTime() - 15 * 60000);
        const windowEnd = new Date(sessionDate.getTime() + 2 * 3600000);
        return now >= windowStart && now <= windowEnd;
    }

    // ── Router ───────────────────────────────────
    function navigateTo(page) {
        // Membership-gated pages
        const gated = ['reserve', 'card', 'mypage', 'guest'];
        if (gated.includes(page) && !state.member) {
            showToast('Please complete your membership application first.');
            page = 'apply';
        }

        $$('.page').forEach(p => {
            p.classList.remove('active');
            p.style.animation = 'none';
        });

        const target = $(`#page-${page}`);
        if (target) {
            void target.offsetWidth; // trigger reflow
            target.style.animation = '';
            target.classList.add('active');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        $$('.nav-links a').forEach(a => {
            a.classList.toggle('active', a.dataset.page === page);
        });

        // Close mobile nav
        $('#nav-links').classList.remove('open');

        window.location.hash = page;

        // Refresh page-specific content
        if (page === 'card') refreshCard();
        if (page === 'mypage') refreshDashboard();
        if (page === 'guest') refreshGuestPage();
    }

    // ── Navigation ───────────────────────────────
    function setupNav() {
        // All links with data-page
        document.addEventListener('click', (e) => {
            const link = e.target.closest('[data-page]');
            if (link) {
                e.preventDefault();
                navigateTo(link.dataset.page);
            }
        });

        // Mobile toggle
        $('#nav-toggle').addEventListener('click', () => {
            $('#nav-links').classList.toggle('open');
        });

        // Scroll shadow on nav
        window.addEventListener('scroll', () => {
            $('#main-nav').classList.toggle('scrolled', window.scrollY > 10);
        });
    }

    // ── Application Form ─────────────────────────
    function setupApplicationForm() {
        const form = $('#application-form');
        const introField = $('#intro');
        const introCount = $('#intro-count');
        const nextBtn = $('#btn-next-step');
        const prevBtn = $('#btn-prev-step');
        const submitBtn = $('#btn-submit-app');
        const pledgeBoxes = $$('input[name="pledge"]');

        // Already a member — show success state
        if (state.member) {
            showMemberSuccess();
            return;
        }

        // Character counter
        introField.addEventListener('input', () => {
            introCount.textContent = introField.value.length;
        });

        // Step 1 → Step 2
        nextBtn.addEventListener('click', () => {
            const alias = $('#alias');
            const email = $('#email');

            let valid = true;
            [alias, email, introField].forEach(f => {
                if (!f.value.trim()) {
                    f.classList.add('invalid');
                    valid = false;
                } else {
                    f.classList.remove('invalid');
                }
            });

            if (!valid) {
                showToast('Please fill in all required fields.');
                return;
            }

            $('#form-step-1').classList.remove('active');
            $('#form-step-2').classList.add('active');
            $$('.progress-step').forEach(s => s.classList.add('active'));
            $('.progress-line').classList.add('filled');
        });

        // Step 2 → Step 1
        prevBtn.addEventListener('click', () => {
            $('#form-step-2').classList.remove('active');
            $('#form-step-1').classList.add('active');
            $$('.progress-step')[1].classList.remove('active');
            $('.progress-line').classList.remove('filled');
        });

        // Pledge checkboxes
        pledgeBoxes.forEach(cb => {
            cb.addEventListener('change', () => {
                const allChecked = Array.from(pledgeBoxes).every(c => c.checked);
                submitBtn.disabled = !allChecked;
            });
        });

        // Submit
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const allChecked = Array.from(pledgeBoxes).every(c => c.checked);
            if (!allChecked) return;

            state.member = {
                alias: $('#alias').value.trim(),
                email: $('#email').value.trim(),
                intro: introField.value.trim(),
                referral: $('#referral').value,
                id: generateId(),
                joinDate: new Date().toISOString(),
                sessionsAttended: 0
            };
            state.guestPasses = 0;
            saveState();

            showToast('Welcome to Wellmoment! Your membership is confirmed.');
            showMemberSuccess();
        });
    }

    function showMemberSuccess() {
        const wrapper = $('.form-wrapper');
        if (!wrapper || !state.member) return;
        wrapper.innerHTML = `
            <div style="text-align:center;padding:var(--space-3xl) 0;">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--forest)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                <h3 style="font-family:var(--font-serif);color:var(--forest);margin:var(--space-lg) 0 var(--space-sm);">You're a Member</h3>
                <p style="color:var(--charcoal-light);margin-bottom:var(--space-sm);">Welcome, <strong>${state.member.alias}</strong></p>
                <p style="color:var(--charcoal-light);font-size:0.85rem;margin-bottom:var(--space-2xl);">Member ID: ${state.member.id}</p>
                <a href="#reserve" class="btn btn-primary" data-page="reserve">Reserve a Session</a>
            </div>
        `;
    }

    // ── Reservation ──────────────────────────────
    function setupReservation() {
        let selectedSession = null;
        let selectedSpot = null;

        // Session selection
        $$('.session-card').forEach(card => {
            card.addEventListener('click', () => {
                selectedSession = card.dataset.session;
                $$('.session-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');

                setTimeout(() => {
                    $('#reserve-step-1').classList.remove('active');
                    $('#reserve-step-2').classList.add('active');
                }, 300);
            });
        });

        // Back to sessions
        $('#btn-back-session').addEventListener('click', () => {
            $('#reserve-step-2').classList.remove('active');
            $('#reserve-step-1').classList.add('active');
        });

        // Spot selection
        $$('.spot-card').forEach(card => {
            card.addEventListener('click', () => {
                selectedSpot = card.dataset.spot;
                $$('.spot-card').forEach(c => c.classList.remove('selected'));
                card.classList.add('selected');

                // Calculate next session date
                const sessionDay = selectedSession === 'wednesday' ? 3 : 0;
                const sessionHour = selectedSession === 'wednesday' ? 20 : 15;
                const nextDate = getNextSessionDate(sessionDay, sessionHour);

                state.reservation = {
                    session: selectedSession,
                    spot: selectedSpot,
                    date: nextDate.toISOString()
                };
                state.checkedIn = false;
                saveState();

                // Show confirmation
                const spotNames = { apgujeong: 'Apgujeong', yaksu: 'Yaksu', mangwon: 'Mangwon' };
                const sessionLabels = {
                    wednesday: 'Wednesday — 8:00 PM',
                    sunday: 'Sunday — 3:00 PM'
                };

                $('#confirm-session').textContent = sessionLabels[selectedSession];
                $('#confirm-spot').textContent = spotNames[selectedSpot];
                $('#confirm-date').textContent = formatDate(nextDate);

                setTimeout(() => {
                    $('#reserve-step-2').classList.remove('active');
                    $('#reserve-step-3').classList.add('active');
                }, 300);
            });
        });
    }

    // ── Membership Card ──────────────────────────
    function setupCard() {
        $('#btn-checkin').addEventListener('click', performCheckin);
        $('#btn-simulate-checkin').addEventListener('click', performCheckin);
        $('#lockin-dismiss').addEventListener('click', () => {
            $('#lockin-overlay').classList.remove('active');
            setTimeout(() => {
                $('#lockin-overlay').style.display = 'none';
            }, 600);
        });
    }

    function performCheckin() {
        if (!state.member || !state.reservation) {
            showToast('No reservation found.');
            return;
        }

        state.checkedIn = true;

        // Add session to history
        const spotNames = { apgujeong: 'Apgujeong', yaksu: 'Yaksu', mangwon: 'Mangwon' };
        const prompts = [
            "What would you do if no one was watching?",
            "When was the last time you felt truly at peace?",
            "What are you holding onto that you could let go?",
            "If you could have a conversation with your younger self, what would you say?",
            "What does 'enough' look like to you?",
            "What silence taught you this week?",
            "Describe a moment that changed how you see the world.",
            "What would you do with a year of complete freedom?",
            "Who is someone you admire but have never met?",
            "What is the most courageous thing you've done quietly?"
        ];

        const anonymousNames = [
            'Quiet River', 'Morning Fog', 'Gentle Wave', 'Still Mountain',
            'Soft Rain', 'Deep Root', 'Warm Stone', 'Clear Sky',
            'Old Pine', 'Night Bloom', 'Calm Shore', 'Slow Ember'
        ];

        const session = {
            date: new Date().toISOString(),
            spot: state.reservation.spot,
            spotName: spotNames[state.reservation.spot] || state.reservation.spot,
            duration: 2,
            prompt: prompts[Math.floor(Math.random() * prompts.length)],
            inspirations: [
                {
                    alias: anonymousNames[Math.floor(Math.random() * anonymousNames.length)],
                    note: 'A meaningful encounter during the session.'
                }
            ]
        };

        state.sessions.push(session);

        // Grant guest passes after 3 sessions
        if (state.sessions.length >= 3) {
            const totalPasses = Math.floor(state.sessions.length / 3);
            const usedPasses = state.sessions.length >= 3 ? (state.member.passesUsed || 0) : 0;
            state.guestPasses = Math.max(0, totalPasses - usedPasses);
        }

        if (state.member) {
            state.member.sessionsAttended = state.sessions.length;
        }

        saveState();

        // Show lock-in animation
        const overlay = $('#lockin-overlay');
        overlay.style.display = 'flex';
        requestAnimationFrame(() => {
            overlay.classList.add('active');
        });

        // Refresh card after animation
        setTimeout(() => refreshCard(), 500);
    }

    function refreshCard() {
        if (!state.member) return;

        $('#card-name').textContent = state.member.alias;
        $('#card-id').textContent = state.member.id;

        // Tier
        const sessions = state.sessions.length;
        let tier = 'Member';
        if (sessions >= 10) tier = 'Elder';
        else if (sessions >= 5) tier = 'Regular';
        $('#card-tier').textContent = tier;

        // QR Code
        generateQR();

        // Validity
        const validityDot = $('.validity-dot');
        const validityText = $('.validity-text');
        const checkinBtn = $('#btn-checkin');

        if (state.checkedIn) {
            validityDot.className = 'validity-dot active';
            validityText.textContent = 'Active — Session in progress';
            checkinBtn.disabled = true;
            checkinBtn.textContent = 'Checked In';
        } else if (state.reservation) {
            const active = isSessionActive(state.reservation);
            if (active) {
                validityDot.className = 'validity-dot active';
                validityText.textContent = 'Active — Ready for check-in';
                checkinBtn.disabled = false;
            } else {
                validityDot.className = 'validity-dot inactive';
                validityText.textContent = 'Inactive — Awaiting session time';
                checkinBtn.disabled = false; // Allow demo check-in
            }
        } else {
            validityDot.className = 'validity-dot inactive';
            validityText.textContent = 'Inactive — No upcoming session';
            checkinBtn.disabled = true;
        }

        // Next session info
        if (state.reservation) {
            const sessionDay = state.reservation.session === 'wednesday' ? 3 : 0;
            const sessionHour = state.reservation.session === 'wednesday' ? 20 : 15;
            const nextDate = getNextSessionDate(sessionDay, sessionHour);
            const spotNames = { apgujeong: 'Apgujeong', yaksu: 'Yaksu', mangwon: 'Mangwon' };
            $('#next-session-info').textContent =
                `${formatDate(nextDate)} at ${formatTime(nextDate)} — ${spotNames[state.reservation.spot] || state.reservation.spot}`;
        } else {
            $('#next-session-info').textContent = 'No reservation found';
        }
    }

    function generateQR() {
        const container = $('#card-qr');
        container.innerHTML = '';

        if (!state.member) return;

        const payload = JSON.stringify({
            id: state.member.id,
            alias: state.member.alias,
            ts: Date.now(),
            valid: state.checkedIn || isSessionActive(state.reservation)
        });

        if (typeof QRious !== 'undefined') {
            const canvas = document.createElement('canvas');
            container.appendChild(canvas);
            new QRious({
                element: canvas,
                value: payload,
                size: 140,
                foreground: '#2C4A3E',
                background: '#FFFFFF',
                level: 'M'
            });
        } else {
            // Fallback: draw a pattern
            const canvas = document.createElement('canvas');
            canvas.width = 140;
            canvas.height = 140;
            container.appendChild(canvas);
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#2C4A3E';
            // Simple grid pattern as placeholder
            const size = 7;
            const cellSize = 140 / (size + 2);
            for (let i = 0; i < size; i++) {
                for (let j = 0; j < size; j++) {
                    if (Math.random() > 0.4) {
                        ctx.fillRect(
                            (i + 1) * cellSize,
                            (j + 1) * cellSize,
                            cellSize - 1,
                            cellSize - 1
                        );
                    }
                }
            }
            // Corner squares
            drawFinderPattern(ctx, cellSize, cellSize, cellSize * 3);
            drawFinderPattern(ctx, cellSize * (size - 2), cellSize, cellSize * 3);
            drawFinderPattern(ctx, cellSize, cellSize * (size - 2), cellSize * 3);
        }
    }

    function drawFinderPattern(ctx, x, y, size) {
        ctx.fillStyle = '#2C4A3E';
        ctx.fillRect(x, y, size, size);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + size * 0.15, y + size * 0.15, size * 0.7, size * 0.7);
        ctx.fillStyle = '#2C4A3E';
        ctx.fillRect(x + size * 0.3, y + size * 0.3, size * 0.4, size * 0.4);
    }

    // ── Dashboard ────────────────────────────────
    function refreshDashboard() {
        if (!state.member) return;

        const sessions = state.sessions;
        const totalHours = sessions.reduce((acc, s) => acc + (s.duration || 2), 0);

        $('#total-hours').textContent = totalHours;
        $('#sessions-count').textContent = `${sessions.length} session${sessions.length !== 1 ? 's' : ''} completed`;

        // Draw progress ring
        drawHoursRing(totalHours);

        // Places I've Rested
        const placesList = $('#places-list');
        const placeCounts = {};
        sessions.forEach(s => {
            const name = s.spotName || s.spot;
            placeCounts[name] = (placeCounts[name] || 0) + 1;
        });

        if (Object.keys(placeCounts).length > 0) {
            placesList.innerHTML = Object.entries(placeCounts)
                .map(([name, count]) => `
                    <div class="place-item">
                        <span class="place-name">${name}</span>
                        <span class="place-visits">${count} visit${count > 1 ? 's' : ''}</span>
                    </div>
                `).join('');
        } else {
            placesList.innerHTML = '<p class="empty-state">Your resting places will appear here after your first session.</p>';
        }

        // Inspirations I've Met
        const inspList = $('#inspirations-list');
        const allInspirations = sessions.flatMap(s => (s.inspirations || []).map(i => ({
            ...i,
            date: s.date
        })));

        if (allInspirations.length > 0) {
            inspList.innerHTML = allInspirations.slice(-5).reverse().map(i => `
                <div class="inspiration-item">
                    <div class="inspiration-alias">${i.alias}</div>
                    <div class="inspiration-note">${i.note}</div>
                    <div class="inspiration-date">${new Date(i.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                </div>
            `).join('');
        } else {
            inspList.innerHTML = '<p class="empty-state">Anonymous encounters from your sessions will be logged here.</p>';
        }

        // Daily Prompts
        const promptsList = $('#prompts-list');
        const allPrompts = sessions.filter(s => s.prompt).map(s => ({
            text: s.prompt,
            date: s.date
        }));

        if (allPrompts.length > 0) {
            promptsList.innerHTML = allPrompts.slice(-5).reverse().map(p => `
                <div class="prompt-item">
                    <div class="prompt-date">${new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                    <div class="prompt-text">"${p.text}"</div>
                </div>
            `).join('');
        } else {
            promptsList.innerHTML = '<p class="empty-state">Session conversation topics will be archived for later reflection.</p>';
        }
    }

    function drawHoursRing(hours) {
        const canvas = $('#hours-ring');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const radius = 75;
        const lineWidth = 8;

        ctx.clearRect(0, 0, w, h);

        // Background ring
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#E8DFD0';
        ctx.lineWidth = lineWidth;
        ctx.stroke();

        // Progress ring (max 100 hours for full circle)
        const progress = Math.min(hours / 100, 1);
        if (progress > 0) {
            ctx.beginPath();
            ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
            ctx.strokeStyle = '#2C4A3E';
            ctx.lineWidth = lineWidth;
            ctx.lineCap = 'round';
            ctx.stroke();
        }
    }

    // ── Guest Pass ───────────────────────────────
    function setupGuestPass() {
        const form = $('#guest-form');
        const sendBtn = $('#btn-send-pass');

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            if (state.guestPasses <= 0) {
                showToast('No guest passes available.');
                return;
            }

            const name = $('#guest-name').value.trim();
            const email = $('#guest-email').value.trim();

            if (!name || !email) {
                showToast('Please fill in all fields.');
                return;
            }

            state.guestPasses--;
            if (!state.member.passesUsed) state.member.passesUsed = 0;
            state.member.passesUsed++;
            saveState();

            showToast(`Guest pass sent to ${name}!`);
            form.reset();
            refreshGuestPage();
        });
    }

    function refreshGuestPage() {
        if (!state.member) return;

        $('#passes-remaining').textContent = state.guestPasses;
        $('#btn-send-pass').disabled = state.guestPasses <= 0;

        // Beverage discount
        const lockOverlay = $('#beverage-lock');
        const barcodeArea = $('#barcode-area');

        if (state.checkedIn) {
            lockOverlay.style.display = 'none';
            barcodeArea.style.display = 'block';
            generateBarcode();
            $('#barcode-expiry').textContent = 'Valid until session ends';
        } else {
            lockOverlay.style.display = 'flex';
            barcodeArea.style.display = 'none';
        }
    }

    function generateBarcode() {
        const canvas = $('#barcode-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;

        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);

        // Generate barcode pattern from member ID
        const code = state.member ? state.member.id : 'WM-000000';
        const barWidth = 2;
        let x = 20;

        ctx.fillStyle = '#2C4A3E';

        for (let i = 0; i < code.length; i++) {
            const charCode = code.charCodeAt(i);
            // Convert to binary-like bar pattern
            for (let bit = 7; bit >= 0; bit--) {
                if ((charCode >> bit) & 1) {
                    ctx.fillRect(x, 10, barWidth, h - 30);
                }
                x += barWidth + 1;
                if (x > w - 20) break;
            }
            x += 2; // space between chars
            if (x > w - 20) break;
        }

        // Code text below
        ctx.fillStyle = '#333333';
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(code + ' — WELLMOMENT BEVERAGE', w / 2, h - 6);
    }

    // ── Initialization ───────────────────────────
    function init() {
        setupNav();
        setupApplicationForm();
        setupReservation();
        setupCard();
        setupGuestPass();

        // Initial route
        const hash = window.location.hash.slice(1);
        if (hash && hash !== 'landing') {
            navigateTo(hash);
        }

        // If member exists, update card-dependent UI
        if (state.member) {
            refreshCard();
        }

        // Hash change listener
        window.addEventListener('hashchange', () => {
            const page = window.location.hash.slice(1) || 'landing';
            navigateTo(page);
        });
    }

    // Start
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
