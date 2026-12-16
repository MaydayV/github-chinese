/**
 * @file chrome/src/features/ui-localization.js
 * 静态界面词库汉化：基于 locals.js 的 DOM 翻译、相对时间转换、React 全局顶栏适配
 */

    function isReactGlobalNavPortalNode(node) {
        const element = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
        if (!element) return false;

        const quickSearchSelector = '#search-suggestions-dialog, [aria-label="Quick search"], [aria-label="Search suggestions"]';
        if (element.closest?.(quickSearchSelector)) {
            return true;
        }
        const portalRoot = element.closest?.('#__primerPortalRoot__');
        if (portalRoot) {
            return true;
        }
        if (element.id === '__primerPortalRoot__') {
            return Boolean(element.firstElementChild || element.querySelector?.('*'));
        }
        return false;
    }

    function setupReactGlobalNavTranslation() {
        if (typeof document === 'undefined' || typeof window === 'undefined') return;

        const labels = I18N.conf.reactGlobalNavLabels || {};
        const dataContentLabelSelector = 'header.GlobalNav [data-component="text"][data-content]';
        const portalSurfaceSelector = [
            '#__primerPortalRoot__ [role="menu"]',
            '#__primerPortalRoot__ [role="listbox"]',
            '#__primerPortalRoot__ [role="dialog"]',
            '#__primerPortalRoot__ dialog',
            '#__primerPortalRoot__ [role="tooltip"]',
            '#__primerPortalRoot__ [data-component="Portal"]',
            '#__primerPortalRoot__ > *',
            '#search-suggestions-dialog',
            '[aria-label="Quick search"]',
            '[aria-label="Search suggestions"]',
        ].join(', ');
        const searchSurfaceSelector = 'qbsearch-input';
        const searchModuleSelector = 'header.GlobalNav [class*="Search-module__"]';
        const quickSearchSurfaceSelector = [
            '#search-suggestions-dialog',
            '[aria-label="Quick search"]',
            '[aria-label="Search suggestions"]',
            searchSurfaceSelector,
            '[data-testid="quick-search-input-overlay"]',
        ].join(', ');
        const unsafeTextSelector = [
            'textarea',
            '[contenteditable=""]',
            '[contenteditable="true"]',
            '[contenteditable="plaintext-only"]',
            '.notranslate',
            '[translate="no"]',
            'code',
            'pre',
            'kbd',
            'svg',
            'img',
            'canvas',
            'video',
            '#qb-input-query',
            '.QueryBuilder-StyledInputContainer',
            '.styled-input-content',
            '[data-testid="quick-search-input-overlay"]',
            'span.ActionListItem-descriptionWrap',
            'a[data-hovercard-type="user"]',
            'a.user-mention',
        ].join(', ');
        const translatableAttributeNames = ['title', 'aria-label', 'data-visible-text', 'placeholder'];
        const reactGlobalNavIdleMs = 250;
        const reactGlobalNavRetryMs = 250;
        const maxHeaderRetryCount = 4;
        let timer = null;
        let headerObserver = null;
        let lastReactGlobalNavMutationAt = Date.now();
        let lastReactGlobalNavPortalMutationAt = Date.now();
        let isApplyingNavTranslation = false;
        let headerRetryCount = 0;
        let portalRafId = 0;
        let portalTimers = [];
        let globalNavStaticIndex = null;
        let cachedNavPageType = '';
        const navLabelCache = new Map();
        const observedSurfaces = new WeakSet();

        function isReactGlobalNavSearchActive() {
            const active = document.activeElement;
            return !!active?.closest?.(`${searchModuleSelector}, ${quickSearchSurfaceSelector}`)
                || !!document.querySelector('#search-suggestions-dialog, #__primerPortalRoot__ [aria-label="Quick search"], #__primerPortalRoot__ [aria-label="Search suggestions"]');
        }

        function isReactGlobalNavSurfaceIdle(surfaceType = 'header') {
            const lastMutationAt = surfaceType === 'portal'
                ? lastReactGlobalNavPortalMutationAt
                : lastReactGlobalNavMutationAt;
            return Date.now() - lastMutationAt >= reactGlobalNavIdleMs;
        }

        function canTranslateReactGlobalNavHeader() {
            return document.readyState === 'complete'
                && isReactGlobalNavSurfaceIdle('header')
                && !isReactGlobalNavSearchActive();
        }

        function getGlobalNavStaticIndex() {
            if (globalNavStaticIndex) return globalNavStaticIndex;
            globalNavStaticIndex = new Map();
            const locale = I18N[CONFIG.LANG];
            if (!locale) return globalNavStaticIndex;

            for (const section of Object.values(locale)) {
                const dict = section?.static;
                if (!dict || typeof dict !== 'object') continue;
                for (const [key, value] of Object.entries(dict)) {
                    if (typeof value === 'string' && value && value !== key && !globalNavStaticIndex.has(key)) {
                        globalNavStaticIndex.set(key, value);
                    }
                }
            }
            return globalNavStaticIndex;
        }

        function findStaticGlobalNavLabel(source) {
            const locale = I18N[CONFIG.LANG];
            const pageDict = typeof pageConfig !== 'undefined' ? pageConfig?.staticDict : null;
            if (pageDict && Object.hasOwn(pageDict, source)) {
                const val = pageDict[source];
                if (typeof val === 'string' && val && val !== source) return val;
            }
            const publicDict = locale?.public?.static;
            if (publicDict && Object.hasOwn(publicDict, source)) {
                const val = publicDict[source];
                if (typeof val === 'string' && val && val !== source) return val;
            }
            return getGlobalNavStaticIndex().get(source) || null;
        }

        function findRegexpGlobalNavLabel(source) {
            const locale = I18N[CONFIG.LANG];
            if (!locale) return null;

            const currentRules = typeof pageConfig !== 'undefined' && Array.isArray(pageConfig?.regexpRules)
                ? pageConfig.regexpRules
                : [];
            const publicRules = Array.isArray(locale.public?.regexp) ? locale.public.regexp : [];
            const candidateRuleLists = currentRules.length ? [currentRules] : [publicRules];

            for (const rules of candidateRuleLists) {
                for (const [pattern, replacement] of rules) {
                    const re = pattern?.global
                        ? new RegExp(pattern.source, pattern.flags.replace('g', ''))
                        : pattern;
                    const match = source.match(re);
                    if (!match || match.index !== 0 || match[0] !== source) continue;

                    const label = source.replace(re, replacement);
                    if (label !== source) return label;
                }
            }

            return null;
        }

        function isCustomGlobalNavEntry(source) {
            return typeof GhcnMaintenance !== 'undefined' && typeof maintenanceData !== 'undefined'
                && maintenanceData.entries.length
                && Boolean(GhcnMaintenance.lookup(maintenanceData.entries, source, window.location));
        }

        function hasCustomGlobalNavWrite(node, field, value) {
            return typeof hasCustomWrite === 'function' && typeof maintenanceData !== 'undefined'
                && maintenanceData.entries.length && hasCustomWrite(node, field, value);
        }

        function rememberCustomGlobalNavWrite(node, field, value) {
            if (typeof rememberCustomWrite === 'function') {
                rememberCustomWrite(node, field, value);
            }
        }

        function resolveReactGlobalNavLabel(source) {
            if (typeof GhcnMaintenance !== 'undefined' && typeof maintenanceData !== 'undefined' && maintenanceData.entries.length) {
                const custom = GhcnMaintenance.lookup(maintenanceData.entries, source, window.location);
                if (custom) return custom !== source ? custom : null;
            }
            if (!/[A-Za-z]/.test(source)) return null;

            const currentType = typeof pageConfig !== 'undefined' ? (pageConfig?.currentPageType || '') : '';
            if (cachedNavPageType !== currentType) {
                cachedNavPageType = currentType;
                navLabelCache.clear();
            }
            if (navLabelCache.has(source)) {
                return navLabelCache.get(source);
            }

            const ownNavLabel = Object.hasOwn(labels, source) && typeof labels[source] === 'string' && labels[source] !== source
                ? labels[source]
                : null;
            const resolved = ownNavLabel || findStaticGlobalNavLabel(source) || findRegexpGlobalNavLabel(source);
            const normalizedResult = resolved && resolved !== source ? resolved : null;

            if (navLabelCache.size >= 2000) {
                navLabelCache.delete(navLabelCache.keys().next().value);
            }
            navLabelCache.set(source, normalizedResult);
            return normalizedResult;
        }

        function normalizeReactGlobalNavText(text) {
            return text?.replace(/[\xa0\s]+/g, ' ').trim();
        }

        function translateReactGlobalNavText(text) {
            const source = normalizeReactGlobalNavText(text);
            return source ? resolveReactGlobalNavLabel(source) : null;
        }

        function translateReactGlobalNavElement(element, source) {
            const rawText = source ?? element.textContent;
            const normalized = normalizeReactGlobalNavText(rawText);
            if (!normalized) return;
            if (hasCustomGlobalNavWrite(element, 'textContent', element.textContent)) return;
            const label = resolveReactGlobalNavLabel(normalized);
            if (label && element.textContent !== label) {
                element.textContent = label;
                if (isCustomGlobalNavEntry(normalized)) {
                    rememberCustomGlobalNavWrite(element, 'textContent', label);
                    if (element.firstChild?.nodeType === Node.TEXT_NODE) {
                        rememberCustomGlobalNavWrite(element.firstChild, 'data', label);
                    }
                }
            }
        }

        function shouldSkipReactGlobalNavNode(node) {
            const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
            if (!element) return true;
            if (element.closest?.(unsafeTextSelector)) return true;

            return false;
        }

        function translateReactGlobalNavAttributes(element) {
            translatableAttributeNames.forEach(attributeName => {
                const value = element.getAttribute?.(attributeName);
                if (!value) return;
                if (hasCustomGlobalNavWrite(element, attributeName, value)) return;
                const normalized = normalizeReactGlobalNavText(value);
                const label = normalized ? resolveReactGlobalNavLabel(normalized) : null;
                if (label && value !== label) {
                    if (isCustomGlobalNavEntry(normalized)) rememberCustomGlobalNavWrite(element, attributeName, label);
                    element.setAttribute(attributeName, label);
                }
            });
        }

        function translateReactGlobalNavTextNode(node) {
            if (hasCustomGlobalNavWrite(node, 'data', node.data)) return;
            if (node.parentElement
                && typeof node.parentElement.textContent === 'string'
                && hasCustomGlobalNavWrite(node.parentElement, 'textContent', node.parentElement.textContent)) return;
            const normalized = normalizeReactGlobalNavText(node.data);
            const label = normalized ? resolveReactGlobalNavLabel(normalized) : null;
            if (label) {
                const next = node.data.replace(node.data.trim(), () => label);
                if (next !== node.data) {
                    if (isCustomGlobalNavEntry(normalized)) rememberCustomGlobalNavWrite(node, 'data', next);
                    node.data = next;
                }
            } else if (normalized && typeof recordUiMiss === 'function') {
                const parent = node.parentElement;
                if (parent?.closest?.('#__primerPortalRoot__')
                    && !parent.closest?.(`${unsafeTextSelector}, ${quickSearchSurfaceSelector}, [role="listbox"], [role="option"], [data-hovercard-type], .user-mention`)) {
                    if (parent.closest?.('button, [role="button"], [role="menuitem"], [role="tab"], label, a')) {
                        recordUiMiss(normalized, { kind: 'label' });
                    } else if (parent.closest?.('h1, h2, h3, h4, p, span')) {
                        recordUiMiss(normalized);
                    }
                }
            }
        }

        function translateReactGlobalNavSurface(surface) {
            if (!FeatureSet.enable_extension || !surface) return;

            // textarea 只翻译控件文案，拒绝遍历子节点，避免改写用户输入内容。
            if (surface.nodeType === Node.ELEMENT_NODE && surface.tagName === 'TEXTAREA') {
                translateReactGlobalNavAttributes(surface);
                return;
            }

            if (shouldSkipReactGlobalNavNode(surface)) return;

            if (surface.nodeType === Node.ELEMENT_NODE) {
                translateReactGlobalNavAttributes(surface);
            }

            const walker = document.createTreeWalker(
                surface,
                NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
                {
                    acceptNode(node) {
                        if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'TEXTAREA') {
                            translateReactGlobalNavAttributes(node);
                            return NodeFilter.FILTER_REJECT;
                        }
                        return shouldSkipReactGlobalNavNode(node)
                            ? NodeFilter.FILTER_REJECT
                            : NodeFilter.FILTER_ACCEPT;
                    }
                }
            );

            let node;
            while ((node = walker.nextNode())) {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    translateReactGlobalNavAttributes(node);
                } else if (node.nodeType === Node.TEXT_NODE) {
                    translateReactGlobalNavTextNode(node);
                }
            }
        }

        // 顶部搜索按钮的占位文本把 <kbd> 混排在文字中间（Type <kbd>/</kbd> to search），
        // 逐个文本节点翻译会把词条拆碎，所以整体取译文后再按受保护片段回填。
        function translateReactGlobalNavSearchPlaceholder() {
            const placeholder = document.querySelector('header.GlobalNav [class*="Search-module__placeholder__"]');
            if (!placeholder) return;

            const label = translateReactGlobalNavText(placeholder.textContent);
            if (!label || normalizeReactGlobalNavText(placeholder.textContent) === label) return;

            const textNodeGroups = [[]];
            const protectedTexts = [];

            const collectNodes = node => {
                if (node.nodeType === Node.TEXT_NODE) {
                    textNodeGroups[textNodeGroups.length - 1].push(node);
                    return;
                }
                if (node.nodeType !== Node.ELEMENT_NODE) return;

                // 遇到 kbd 之类不可改写的元素，另起一段
                if (node.matches?.(unsafeTextSelector)) {
                    const protectedText = normalizeReactGlobalNavText(node.textContent);
                    if (protectedText) {
                        protectedTexts.push(protectedText);
                        textNodeGroups.push([]);
                    }
                    return;
                }
                node.childNodes.forEach(collectNodes);
            };
            placeholder.childNodes.forEach(collectNodes);

            // 用受保护片段把译文切段；切不出来说明词条和 DOM 对不上，直接放弃，别改坏
            const segments = [];
            let remaining = label;
            for (const protectedText of protectedTexts) {
                const index = remaining.indexOf(protectedText);
                if (index === -1) return;
                segments.push(remaining.slice(0, index));
                remaining = remaining.slice(index + protectedText.length);
            }
            segments.push(remaining);

            const hasNowhereToPut = segments.some((segment, index) =>
                normalizeReactGlobalNavText(segment) && !textNodeGroups[index]?.length);
            if (hasNowhereToPut) return;

            textNodeGroups.forEach((nodes, segmentIndex) => {
                nodes.forEach((node, nodeIndex) => {
                    const nextText = nodeIndex === 0 ? segments[segmentIndex] : '';
                    if (node.data !== nextText) node.data = nextText;
                });
            });
        }

        function translateReactGlobalNavHeader() {
            const header = document.querySelector('header.GlobalNav');
            if (!header) return true;
            if (!canTranslateReactGlobalNavHeader()) return false;

            isApplyingNavTranslation = true;
            try {
                document.querySelectorAll(dataContentLabelSelector).forEach(element => {
                    if (!shouldSkipReactGlobalNavNode(element)) {
                        translateReactGlobalNavElement(element, element.getAttribute('data-content'));
                    }
                });
                translateReactGlobalNavSurface(header);
                translateReactGlobalNavSearchPlaceholder();
            } finally {
                headerObserver?.takeRecords?.();
                isApplyingNavTranslation = false;
            }

            return true;
        }

        function isReactGlobalNavSearchPortal(surface) {
            return surface.matches?.(quickSearchSurfaceSelector)
                || !!surface.querySelector?.(`${quickSearchSurfaceSelector}, #qb-input-query`);
        }

        function translateReactGlobalNavPortals() {
            const rawSurfaces = Array.from(document.querySelectorAll(portalSurfaceSelector))
                .filter(isReactGlobalNavPortalNode);
            if (!rawSurfaces.length) return true;

            const surfaces = rawSurfaces.filter(surface =>
                !rawSurfaces.some(other => other !== surface && other.contains?.(surface)));

            let searchPortalPending = false;
            isApplyingNavTranslation = true;
            try {
                surfaces.forEach(surface => {
                    if (isReactGlobalNavSearchPortal(surface) && !isReactGlobalNavSurfaceIdle('portal')) {
                        searchPortalPending = true;
                        return;
                    }
                    translateReactGlobalNavSurface(surface);
                });
            } finally {
                headerObserver?.takeRecords?.();
                isApplyingNavTranslation = false;
            }

            return !searchPortalPending;
        }

        function translateReactGlobalNavLabels(options = { requireSettledHeader: true }) {
            if (!FeatureSet.enable_extension) return;
            observeReactGlobalNav();

            const headerTranslated = translateReactGlobalNavHeader();
            const portalsTranslated = translateReactGlobalNavPortals();

            if (headerTranslated && portalsTranslated) {
                headerRetryCount = 0;
                return;
            }

            if (isReactGlobalNavSearchActive()) {
                return;
            }

            if ((options.requireSettledHeader && !headerTranslated) || !portalsTranslated) {
                if (headerRetryCount < maxHeaderRetryCount) {
                    headerRetryCount += 1;
                    scheduleReactGlobalNavTranslation(reactGlobalNavRetryMs, options);
                }
            }
        }

        function scheduleReactGlobalNavTranslation(delay = 800, options = {}) {
            window.clearTimeout(timer);
            timer = window.setTimeout(() => translateReactGlobalNavLabels(options), delay);
        }

        function translateReactGlobalNavPortalsSoon() {
            if (!FeatureSet.enable_extension) return;

            if (portalRafId && typeof window.cancelAnimationFrame === 'function') {
                window.cancelAnimationFrame(portalRafId);
                portalRafId = 0;
            }
            portalTimers.forEach(id => window.clearTimeout(id));
            portalTimers = [];

            const translatePortals = () => {
                observeReactGlobalNav();
                translateReactGlobalNavPortals();
            };

            portalRafId = window.requestAnimationFrame(translatePortals);
            [80, 200].forEach(delay => {
                portalTimers.push(window.setTimeout(translatePortals, delay));
            });
        }

        let navSeriesTimers = [];
        function scheduleReactGlobalNavSeries() {
            headerRetryCount = 0;
            navSeriesTimers.forEach(id => window.clearTimeout(id));
            navSeriesTimers = [];
            [150, 500, 1200].forEach(delay => {
                navSeriesTimers.push(window.setTimeout(() => translateReactGlobalNavLabels({ requireSettledHeader: true }), delay));
            });
        }

        scheduleReactGlobalNavRefresh = scheduleReactGlobalNavSeries;
        scheduleReactGlobalNavPortals = translateReactGlobalNavPortalsSoon;

        function recordReactGlobalNavMutation(surface) {
            if (surface?.id === '__primerPortalRoot__' || surface?.closest?.('#__primerPortalRoot__')) {
                lastReactGlobalNavPortalMutationAt = Date.now();
                return;
            }

            lastReactGlobalNavMutationAt = Date.now();
        }

        function observeReactGlobalNav() {
            if (!headerObserver) {
                headerObserver = new MutationObserver(mutations => {
                    if (isApplyingNavTranslation) return;
                    mutations.forEach(mutation => recordReactGlobalNavMutation(mutation.target));
                    headerRetryCount = 0;
                    translateReactGlobalNavPortalsSoon();
                    scheduleReactGlobalNavTranslation(reactGlobalNavRetryMs, { requireSettledHeader: true });
                });
            }

            [
                document.querySelector('header.GlobalNav'),
                document.querySelector('#__primerPortalRoot__'),
                document.querySelector('#search-suggestions-dialog'),
                document.querySelector('[aria-label="Quick search"]'),
                document.querySelector('[aria-label="Search suggestions"]'),
            ].forEach(surface => {
                if (!surface || observedSurfaces.has(surface)) return;

                observedSurfaces.add(surface);
                recordReactGlobalNavMutation(surface);
                headerObserver.observe(surface, {
                    childList: true,
                    subtree: true,
                    characterData: true,
                });
            });
        }

        function startReactGlobalNavTranslation() {
            observeReactGlobalNav();
            scheduleReactGlobalNavSeries();
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', startReactGlobalNavTranslation, { once: true });
        } else {
            startReactGlobalNavTranslation();
        }

        window.addEventListener('turbo:load', scheduleReactGlobalNavSeries);
        ['click', 'focusin', 'focusout', 'pointerover'].forEach(eventName => {
            document.addEventListener(eventName, event => {
                if (!FeatureSet.enable_extension) return;
                const navSurfaceSelector = eventName === 'pointerover'
                    ? 'header.GlobalNav, header.AppHeader, #__primerPortalRoot__'
                    : 'header, button, [role="button"], [aria-haspopup], [aria-expanded], [aria-controls], #__primerPortalRoot__, textarea';
                if (!event.target?.closest?.(navSurfaceSelector)) {
                    return;
                }
                headerRetryCount = 0;
                translateReactGlobalNavPortalsSoon();
                scheduleReactGlobalNavTranslation(reactGlobalNavRetryMs, { requireSettledHeader: true });
            }, true);
        });
    }

    /**
     * watchUpdate 函数：监视页面变化，根据变化的节点进行翻译
     */

    function isFallbackRepositoryPath(pathname) {
        const reservedRoots = new Set([
            'home', 'dashboard', 'feed', 'copilot', 'spark', 'signup', 'account_verifications',
            'login', 'logout', 'session', 'sessions', 'password_reset', 'orgs', 'organizations',
            'explore', 'topics', 'notifications', 'watching', 'stars', 'issues', 'pulls', 'repos',
            'search', 'trending', 'showcases', 'new', 'import', 'settings', 'installations',
            'marketplace', 'apps', 'account', 'projects', 'redeem', 'discussions', 'collections',
            'sponsors', 'sponsoring', 'github-copilot', 'codespaces', 'developer', 'features',
            'security', 'sitemap', 'education', 'mcp', 'users', 'billing', 'plans',
        ]);
        const segments = pathname.split('/');
        if (segments.length < 3) return false;

        const owner = segments[1];
        const repo = segments[2];
        const isSegment = segment => /^[A-Za-z0-9._-]+$/.test(segment) && !/^\.+$/.test(segment);
        if (!isSegment(owner) || !isSegment(repo) || reservedRoots.has(owner.toLowerCase())) return false;

        const extra = segments.slice(3);
        const isRoot = extra.length === 0 || (extra.length === 1 && extra[0] === '');
        if (isRoot) return !['enterprise_plan', 'sponsoring'].includes(repo.toLowerCase());
        if (extra.some(segment => segment === '' || segment === '.' || segment === '..')) return false;
        return I18N.conf.rePagePathRepo.test(pathname);
    }

    function detectPageType() {
        const url = new URL(window.location.href);
        const { PAGE_MAP, SPECIAL_SITES } = CONFIG;
        const { hostname, pathname } = url;

        // 基础配置 ===============================================
        const site = PAGE_MAP[hostname] || 'github'; // 通过站点映射获取基础类型
        const isLogin = document.body.classList.contains('logged-in');
        const metaLocation = document.head.querySelector('meta[name="analytics-location"]')?.content || '';

        // 页面特征检测 ============================================
        const isSession = document.body.classList.contains('session-authentication');
        const isHomepage = pathname === '/' && site === 'github';
        const isProfile = document.body.classList.contains('page-profile') || metaLocation === '/<user-name>';
        // analytics-location 带 data-turbo-transient，Turbo 软导航时可能暂时缺失。
        // 使用与当前 URL 一致的仓库元数据和两级路径结构兜底，避免仓库页整页跳过翻译。
        const repositoryNwo = document.head
            .querySelector('meta[name="octolytics-dimension-repository_nwo"]')
            ?.content?.trim() || '';
        const pathRepository = pathname.split('/').slice(1, 3).join('/');
        const hasRepositoryMetadata = hostname === 'github.com'
            && /^[^/]+\/[^/]+$/.test(repositoryNwo)
            && repositoryNwo.toLowerCase() === pathRepository.toLowerCase();
        const isRepository = /\/<user-name>\/<repo-name>/.test(metaLocation)
            || hasRepositoryMetadata
            || (site === 'github'
                && isFallbackRepositoryPath(pathname));
        const isOrganization = /\/<org-login>/.test(metaLocation) || /^\/(?:orgs|organizations)/.test(pathname);

        // 正则配置 ================================================
        const { rePagePathRepo, rePagePathOrg, rePagePath } = I18N.conf;

        // 核心判断逻辑 ============================================
        let pageType;
        switch (true) { // 使用 switch(true) 模式处理多条件分支
            // 1. 登录相关页面
            case isSession:
                pageType = 'session-authentication';
                break;

            // 2. 特殊站点类型（gist/status/skills/education）
            case SPECIAL_SITES.includes(site):
                pageType = site;
                break;

            // 3. 个人资料页
            case isProfile:
                const tabParam = new URLSearchParams(url.search).get('tab');
                pageType = pathname.includes('/stars') ? 'page-profile/stars'
                         : tabParam ? `page-profile/${tabParam}`
                         : 'page-profile';
                break;

            // 4. 首页/仪表盘
            case isHomepage:
                pageType = isLogin ? 'dashboard' : 'homepage';
                break;

            // 5. 代码仓库页
            case isRepository:
                const repoMatch = pathname.match(rePagePathRepo);
                pageType = repoMatch ? `repository/${repoMatch[1]}` : 'repository';
                break;

            // 6. 组织页面
            case isOrganization:
                const orgMatch = pathname.match(rePagePathOrg);
                pageType = orgMatch ? `orgs/${orgMatch[1] || orgMatch.slice(-1)[0]}` : 'orgs';
                break;

            // 7. 默认处理逻辑
            default:
                const pathMatch = pathname.match(rePagePath);
                pageType = pathMatch ? (pathMatch[1] || pathMatch.slice(-1)[0]) : false;
        }

        // 词库校验 ================================================
        if (pageType === false || !I18N[CONFIG.LANG]?.[pageType]) {
            return false; // 明确返回 false 表示异常
        }

        return pageType;
    }

    /**
     * 仅翻译当前页面明确列出的属性原文，并可进一步限定路径。
     */
    function transPageAttributes(node, rules) {
        for (const [selector, name, translations, pathname] of rules) {
            const text = node.getAttribute(name);
            if (!text) continue;
            if (maintenanceData.entries.length && hasCustomWrite(node, name, text)) continue;
            const normalized = GhcnMaintenance.normalize ? GhcnMaintenance.normalize(text) : text.trim().replace(/[\xa0\s]+/g, ' ');
            const custom = GhcnMaintenance.lookup(maintenanceData.entries, normalized, window.location);
            const translated = custom || translations[text];
            // 使用当前路径，避免 SPA 从议题视图返回列表后继续沿用视图排序规则。
            if (typeof translated === 'string' && translated !== text
                && (!pathname || pathname.test(window.location.pathname)) && node.matches(selector)) {
                if (custom) rememberCustomWrite(node, name, translated);
                node.setAttribute(name, translated);
            }
        }
    }

    /** 翻译页面标题。 */
    function transTitle() {
        if (!FeatureSet.enable_extension) return;
        const text = document.title; // 获取标题文本内容
        let translatedText = Object.hasOwn(pageConfig.titleStaticDict, text) ? pageConfig.titleStaticDict[text] : '';
        if (!translatedText) {
            for (const [pattern, replacement] of pageConfig.titleRegexpRules) {
                translatedText = text.replace(pattern, replacement);
                if (translatedText !== text) break;
            }
        }
        if (translatedText) {
            document.title = translatedText;
        } else if (text && typeof recordUiMiss === 'function') {
            const cleanTitle = text.replace(/\s*·\s*GitHub\s*$/, '').trim();
            const repoNwo = document.head?.querySelector?.('meta[name="octolytics-dimension-repository_nwo"]')?.content?.trim() || '';
            if (cleanTitle && !cleanTitle.includes('/') && (!repoNwo || !cleanTitle.includes(repoNwo))) {
                recordUiMiss(cleanTitle, { kind: 'title' });
            }
        }
    }

    const TIME_MONTH_MAP = {
        jan: 1, january: 1,
        feb: 2, february: 2,
        mar: 3, march: 3,
        apr: 4, april: 4,
        may: 5,
        jun: 6, june: 6,
        jul: 7, july: 7,
        aug: 8, august: 8,
        sep: 9, sept: 9, september: 9,
        oct: 10, october: 10,
        nov: 11, november: 11,
        dec: 12, december: 12,
    };
    const TIME_MONTH_PATTERN = '(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\\.?';
    const TIME_RELATIVE_UNITS = {
        second: '秒',
        minute: '分钟',
        hour: '小时',
        day: '天',
        week: '周',
        month: '个月',
        year: '年',
    };
    const TIME_EXACT_PHRASES = {
        'just now': '刚刚',
        now: '刚刚',
        yesterday: '昨天',
        tomorrow: '明天',
        'last week': '上周',
        'last month': '上个月',
        'last year': '去年',
        'next week': '下周',
        'next month': '下个月',
        'next year': '明年',
    };

    /**
     * 把英文时间文本换成中文语序（严格整段匹配，避免误改用户名、版本号与提交哈希）。
     * @param {string} text - 时间元素原始文本。
     * @returns {string} 转换后的时间文本。
     */
    function transTimeText(text) {
        const stripped = text.replace(/\bon\s+/gi, (match, offset) => offset === 0 ? ' ' : '');
        const trimmed = stripped.trim();
        if (!trimmed) return stripped;

        // `Jan 5, 2026` / `January 5, 2026` / `Jan 5 2026`
        let match = trimmed.match(new RegExp(`^${TIME_MONTH_PATTERN}\\s+(\\d{1,2}),?\\s+(\\d{4})$`, 'i'));
        if (match) {
            const month = TIME_MONTH_MAP[match[1].replace(/\.$/, '').toLowerCase()];
            const day = Number(match[2]);
            if (month && day >= 1 && day <= 31) return `${match[3]}年${month}月${day}日`;
        }

        // `5 Jan 2026` / `5 Jan, 2026`
        match = trimmed.match(new RegExp(`^(\\d{1,2})\\s+${TIME_MONTH_PATTERN},?\\s+(\\d{4})$`, 'i'));
        if (match) {
            const day = Number(match[1]);
            const month = TIME_MONTH_MAP[match[2].replace(/\.$/, '').toLowerCase()];
            if (month && day >= 1 && day <= 31) return `${match[3]}年${month}月${day}日`;
        }

        // `Jul 15`（当年日期，无年份）
        match = trimmed.match(new RegExp(`^${TIME_MONTH_PATTERN}\\s+(\\d{1,2})$`, 'i'));
        if (match) {
            const month = TIME_MONTH_MAP[match[1].replace(/\.$/, '').toLowerCase()];
            const day = Number(match[2]);
            if (month && day >= 1 && day <= 31) return `${month}月${day}日`;
        }

        // `15 Jul`（当年日期，无年份）
        match = trimmed.match(new RegExp(`^(\\d{1,2})\\s+${TIME_MONTH_PATTERN}$`, 'i'));
        if (match) {
            const day = Number(match[1]);
            const month = TIME_MONTH_MAP[match[2].replace(/\.$/, '').toLowerCase()];
            if (month && day >= 1 && day <= 31) return `${month}月${day}日`;
        }

        // `2 days ago` / `3 hours ago`
        match = trimmed.match(/^(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/i);
        if (match) {
            const unit = TIME_RELATIVE_UNITS[match[2].toLowerCase()];
            if (unit) return `${Number(match[1])}${unit}前`;
        }

        // `in 5 minutes`
        match = trimmed.match(/^in\s+(\d+)\s+(second|minute|hour|day|week|month|year)s?$/i);
        if (match) {
            const unit = TIME_RELATIVE_UNITS[match[2].toLowerCase()];
            if (unit) return `${Number(match[1])}${unit}后`;
        }

        const exactPhrase = TIME_EXACT_PHRASES[trimmed.toLowerCase()];
        if (exactPhrase) return exactPhrase;

        return stripped;
    }

    /**
     * transTimeElement 函数：翻译时间元素文本内容。
     * @param {Element} el - 需要翻译的元素。
     */
    function transTimeElement(el) {
        if (!FeatureSet.enable_extension || !el) return;

        // 时间文本形如 "on Jul 15"，中文语序里不需要这个 on。
        // 前面可能带空白，且部分版本会把 "opened on" 合并到同一个文本节点。
        // 同时只改承载文本的那个节点，避免用 el.textContent 赋值抹掉同级节点。
        const target = el.childNodes.length > 0 ? el.lastChild : el;
        const text = target.textContent;
        if (!text) return;

        const translatedText = transTimeText(text);
        if (translatedText !== text) {
            target.textContent = translatedText;
        }
    }

    /**
     * transElement 函数：翻译指定元素的文本内容或属性。
     * @param {Element|DOMStringMap} el - 需要翻译的元素或元素的数据集 (node.dataset)。
     * @param {string} field - 需要翻译的属性名称或文本内容字段。
     */
    function transElement(el, field) {
        if (!FeatureSet.enable_extension) return false;
        const text = el[field]; // 获取需要翻译的文本
        if (!text) return false; // 当 text 为空时，退出函数
        if (maintenanceData.entries.length && hasCustomWrite(el, field, text)) return false;

        const meta = { isCustom: false };
        const translatedText = transText(text, meta); // 翻译后的文本
        if (translatedText) {
            if (meta.isCustom) rememberCustomWrite(el, field, translatedText);
            el[field] = translatedText; // 替换翻译后的内容
        } else {
            const element = el.nodeType === Node.TEXT_NODE ? el.parentElement : el;
            const missLabelSelector = 'button, [role="button"], [role="menuitem"], [role="tab"], label, nav a, .ActionListItem-label, [class*="UnderlineItem"]';
            const missStructuralSelector = 'h1, h2, h3, h4, .Subhead-heading, .Blankslate-Heading, .Blankslate-Description, [class*="Blankslate-Description"], th, p.note, p[class*="description"]';
            const missExcludeSelector = 'article, .markdown-body, .comment-body, input, textarea, [contenteditable], code, pre, [data-hovercard-type], .user-mention, .AppHeader-context, [role="listbox"], [role="option"], [class*="actorLogin__"], [class*="editorLogin__"], [data-testid="avatar-name"], [data-testid="avatar-link"]';
            if (element && typeof recordUiMiss === 'function' && !element.closest?.(missExcludeSelector)) {
                if (element.closest?.(missLabelSelector)) {
                    recordUiMiss(text, { kind: 'label' });
                } else if (element.closest?.(missStructuralSelector)) {
                    recordUiMiss(text);
                }
            }
        }
    }

    /**
     * transText 函数：翻译文本内容。
     * @param {string} text - 需要翻译的文本内容。
     * @returns {string|boolean} 翻译后的文本内容，如果没有找到对应的翻译，那么返回 false。
     */
    function transText(text, meta = null) {
        const trimmedText = text.trim(); // 去除首尾空格
        if (!trimmedText) return false;
        const cleanedText = trimmedText.replace(/\xa0|[\s]+/g, ' '); // 去除多余空白字符（包括 &nbsp; 空格 换行符）

        let hasCustomEntries = false;
        if (typeof GhcnMaintenance !== 'undefined' && typeof maintenanceData !== 'undefined' && maintenanceData.entries?.length) {
            hasCustomEntries = true;
            const customTranslation = GhcnMaintenance.lookup(maintenanceData.entries, cleanedText, window.location);
            if (customTranslation) {
                if (customTranslation !== cleanedText) {
                    if (meta) meta.isCustom = true;
                    return text.replace(trimmedText, () => customTranslation);
                }
                // 自定义译文与原文一致，显式保留原文，不再回退内置词库
                return false;
            }
        }

        // 判断是否需要跳过翻译
        //  1. 检查内容是否为空或者仅包含空白字符或数字。
        //  2. 检查内容是否仅包含中文字符。
        //  3. 检查内容是否不包含英文字母和符号。
        const shouldSkip = text => /^[\s0-9]*$/.test(text) || /^[\u4e00-\u9fa5]+$/.test(text) || !/[a-zA-Z,.]/.test(text);
        if (shouldSkip(text)) return false;

        // 尝试获取翻译结果
        const translatedText = fetchTranslatedText(cleanedText, hasCustomEntries);

        // 如果找到翻译并且不与清理后的文本相同，则返回替换后的结果
        if (translatedText && translatedText !== cleanedText) {
            return text.replace(trimmedText, () => translatedText); // 替换原字符，保留首尾空白部分
        }

        return false;
    }

    /**
     * fetchTranslatedText 函数：从特定页面的词库中获得翻译文本内容。
     * @param {string} text - 需要翻译的文本内容。
     * @returns {string|boolean} 翻译后的文本内容，如果没有找到对应的翻译，那么返回 false。
     */
    function fetchTranslatedText(text, customAlreadyChecked = false) {
        if (!customAlreadyChecked && typeof GhcnMaintenance !== 'undefined' && typeof maintenanceData !== 'undefined' && maintenanceData.entries?.length) {
            const custom = GhcnMaintenance.lookup(maintenanceData.entries, text, window.location);
            if (custom) return custom;
        }
        const cachedText = pageConfig.textCache.get(text);
        if (cachedText !== undefined) return cachedText;

        const cacheSet = (key, value) => {
            if (!pageConfig.textCache.has(key) && pageConfig.textCache.size >= 5000) {
                pageConfig.textCache.delete(pageConfig.textCache.keys().next().value);
            }
            pageConfig.textCache.set(key, value);
        };

        // 静态翻译
        let translatedText = Object.hasOwn(pageConfig.staticDict, text) ? pageConfig.staticDict[text] : undefined; // 默认翻译 公共部分

        if (typeof translatedText === 'string') {
            cacheSet(text, translatedText);
            return translatedText;
        }

        // 正则翻译
        for (const [pattern, replacement] of pageConfig.regexpRules) {
            translatedText = text.replace(pattern, replacement);
            if (translatedText !== text) {
                cacheSet(text, translatedText);
                return translatedText;
            }
        }

        cacheSet(text, false);
        return false; // 没有翻译条目
    }

    /**
     * transBySelector 函数：通过 CSS 选择器找到页面上的元素，并将其文本内容替换为预定义的翻译。
     */
    function transBySelector() {
        if (!FeatureSet.enable_extension) return;
        // 遍历每个翻译规则
        pageConfig.tranSelectors?.forEach(([selector, translatedText]) => {
            // 使用 CSS 选择器找到对应的元素
            const element = document.querySelector(selector);
            // 如果找到了元素，那么将其文本内容替换为翻译后的文本
            if (element) {
                element.textContent = translatedText;
            }
        })

        // /copilot/agents 页面结构是动态渲染，使用强制替换兜底，避免分段命中失败
        applyCopilotAgentsOverrides();
    }

    function applyCopilotAgentsOverrides() {
        if (window.location.hostname !== 'github.com' || window.location.pathname !== '/copilot/agents') {
            return;
        }

        const setText = (selector, text) => {
            const el = document.querySelector(selector);
            if (el) el.textContent = text;
        };

        setText('h2.Blankslate-Heading', 'Copilot 云端智能体处理例行任务，让您专注于核心工作');
        setText('p.Blankslate-Description', '将测试、依赖项升级、迁移和维护等工作交给智能体处理，节省您的时间。您可以通过 Copilot Chat、命令行、IDE 创建拉取请求，或直接将议题分配给 Copilot 来开始使用。');
        setText('.BannerDescription', '仅在付费计划中可用。试用 Copilot Pro，可免费 30 天。');

        // 兼容不同结构：链接文案可能被拆分或已部分翻译
        document.querySelectorAll('a').forEach((el) => {
            const text = (el.textContent || '').trim();
            if (/capabilities/i.test(text)) {
                el.textContent = '查看 Copilot 云端智能体能力';
            }
        });

        // 试用按钮文案兜底
        document.querySelectorAll('button, a').forEach((el) => {
            const text = (el.textContent || '').trim();
            if (/^start\s+free\s+trial$/i.test(text)) {
                el.textContent = '开始免费试用';
            }
        });
    }

