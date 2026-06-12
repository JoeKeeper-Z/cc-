// Skill 使用统计模块
class SkillStats {
    constructor() {
        this.statsKey = 'claude_skill_stats';
        this.stats = this.loadStats();
    }

    // 加载统计数据
    loadStats() {
        try {
            const saved = localStorage.getItem(this.statsKey);
            return saved ? JSON.parse(saved) : this.initStats();
        } catch (e) {
            return this.initStats();
        }
    }

    // 初始化统计数据
    initStats() {
        return {
            version: '1.0',
            lastUpdated: new Date().toISOString(),
            skills: {},
            dailyStats: {},
            totalCalls: 0
        };
    }

    // 记录 Skill 使用
    recordUsage(skillName, context = '') {
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];

        // 初始化 skill 统计
        if (!this.stats.skills[skillName]) {
            this.stats.skills[skillName] = {
                name: skillName,
                count: 0,
                firstUsed: now.toISOString(),
                lastUsed: now.toISOString(),
                contexts: []
            };
        }

        // 更新 skill 统计
        const skill = this.stats.skills[skillName];
        skill.count++;
        skill.lastUsed = now.toISOString();

        if (context) {
            skill.contexts.unshift({
                time: now.toISOString(),
                context: context.slice(0, 100) // 限制长度
            });
            // 只保留最近 10 条上下文
            if (skill.contexts.length > 10) {
                skill.contexts = skill.contexts.slice(0, 10);
            }
        }

        // 更新每日统计
        if (!this.stats.dailyStats[dateStr]) {
            this.stats.dailyStats[dateStr] = {
                date: dateStr,
                totalCalls: 0,
                skills: {}
            };
        }
        const daily = this.stats.dailyStats[dateStr];
        daily.totalCalls++;
        daily.skills[skillName] = (daily.skills[skillName] || 0) + 1;

        // 更新总计
        this.stats.totalCalls++;
        this.stats.lastUpdated = now.toISOString();

        // 保存
        this.saveStats();

        console.log(`[SkillStats] Recorded: ${skillName} (Total: ${skill.count})`);
        return skill;
    }

    // 保存统计数据
    saveStats() {
        try {
            localStorage.setItem(this.statsKey, JSON.stringify(this.stats));
        } catch (e) {
            console.error('Failed to save stats:', e);
        }
    }

    // 获取热门 Skills
    getTopSkills(limit = 10) {
        return Object.values(this.stats.skills)
            .sort((a, b) => b.count - a.count)
            .slice(0, limit);
    }

    // 获取最近使用的 Skills
    getRecentSkills(limit = 10) {
        return Object.values(this.stats.skills)
            .sort((a, b) => new Date(b.lastUsed) - new Date(a.lastUsed))
            .slice(0, limit);
    }

    // 获取 Skill 统计
    getSkillStats(skillName) {
        return this.stats.skills[skillName] || null;
    }

    // 获取今日统计
    getTodayStats() {
        const today = new Date().toISOString().split('T')[0];
        return this.stats.dailyStats[today] || {
            date: today,
            totalCalls: 0,
            skills: {}
        };
    }

    // 获取本周统计
    getWeekStats() {
        const week = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            week.push(this.stats.dailyStats[dateStr] || {
                date: dateStr,
                totalCalls: 0,
                skills: {}
            });
        }
        return week;
    }

    // 获取总统计
    getSummary() {
        const skillsCount = Object.keys(this.stats.skills).length;
        const activeToday = Object.keys(this.getTodayStats().skills).length;

        return {
            totalCalls: this.stats.totalCalls,
            skillsCount: skillsCount,
            activeToday: activeToday,
            topSkill: this.getTopSkills(1)[0] || null,
            lastUpdated: this.stats.lastUpdated
        };
    }

    // 导出数据
    exportData() {
        return JSON.stringify(this.stats, null, 2);
    }

    // 导入数据
    importData(jsonStr) {
        try {
            const data = JSON.parse(jsonStr);
            if (data.version && data.skills) {
                this.stats = data;
                this.saveStats();
                return true;
            }
        } catch (e) {
            console.error('Failed to import stats:', e);
        }
        return false;
    }

    // 清除所有数据
    clearAll() {
        this.stats = this.initStats();
        this.saveStats();
    }
}

// 创建全局实例
window.skillStats = new SkillStats();

// 自动记录 Skill 调用的包装函数
window.recordSkillCall = function(skillName, context) {
    return window.skillStats.recordUsage(skillName, context);
};

console.log('[SkillStats] Module loaded');
