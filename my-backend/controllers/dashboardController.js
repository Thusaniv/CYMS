const db = require("../config/db");

exports.getStats = async (req, res) => {
    try {

        
        // Get today's date range
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        // Containers IN today
        const [containersInToday] = await db.query(
            `SELECT COUNT(*) as count FROM containers WHERE receive_date >= ? AND receive_date < ?`,
            [today, tomorrow]
        );

        // Containers OUT today
        const [containersOutToday] = await db.query(
            `SELECT COUNT(*) as count FROM containers WHERE out_date >= ? AND out_date < ?`,
            [today, tomorrow]
        );

        // Currently in yard (not checked out)
        const [currentlyInYard] = await db.query(
            `SELECT COUNT(*) as count FROM containers WHERE (is_out = 0 OR is_out IS NULL)`
        );

        // Overstayed containers (more than 7 days in yard)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const [overstayed] = await db.query(
            `SELECT COUNT(*) as count FROM containers 
       WHERE (is_out = 0 OR is_out IS NULL) 
       AND receive_date < ?`,
            [sevenDaysAgo]
        );

        // Revenue this month (from invoices)
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const firstDayOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

        const [revenueThisMonth] = await db.query(
            `SELECT 
        COALESCE(SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END), 0) as paid,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN total_amount ELSE 0 END), 0) as pending
       FROM invoices 
       WHERE created_at >= ? AND created_at < ?`,
            [firstDayOfMonth, firstDayOfNextMonth]
        );

        // Get currency from yard settings
        const [yardSettings] = await db.query(
            `SELECT currency FROM yard_settings WHERE id = 1`
        );

        const paid = Number(revenueThisMonth[0].paid || 0);
        const pending = Number(revenueThisMonth[0].pending || 0);

        res.json({
            containersInToday: containersInToday[0].count,
            containersOutToday: containersOutToday[0].count,
            currentlyInYard: currentlyInYard[0].count,
            overstayed: overstayed[0].count,
            revenue: {
                paid,
                pending,
                total: paid + pending
            },
            currency: yardSettings[0]?.currency || 'INR'
        });

    } catch (error) {
        console.error("GET DASHBOARD STATS ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getWeeklyMovement = async (req, res) => {
    try {
        // Get data for the last 7 days
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const weekData = [];

        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            const nextDate = new Date(date);
            nextDate.setDate(nextDate.getDate() + 1);

            // Containers IN
            const [containersIn] = await db.query(
                `SELECT COUNT(*) as count FROM containers WHERE receive_date >= ? AND receive_date < ?`,
                [date, nextDate]
            );

            // Containers OUT
            const [containersOut] = await db.query(
                `SELECT COUNT(*) as count FROM containers WHERE out_date >= ? AND out_date < ?`,
                [date, nextDate]
            );

            weekData.push({
                day: days[date.getDay()],
                in: containersIn[0].count,
                out: containersOut[0].count
            });
        }

        res.json(weekData);
    } catch (error) {
        console.error("GET WEEKLY MOVEMENT ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getCustomerBreakdown = async (req, res) => {
    try {
        const [customers] = await db.query(
            `SELECT 
        cust.name,
        COUNT(c.id) as value
       FROM containers c
       JOIN customers cust ON c.customer_id = cust.id
       WHERE (c.is_out = 0 OR c.is_out IS NULL)
       GROUP BY cust.id, cust.name
       ORDER BY value DESC
       LIMIT 5`
        );

        // Add colors for the pie chart
        const colors = [
            "hsl(var(--chart-1))",
            "hsl(var(--chart-2))",
            "hsl(var(--chart-3))",
            "hsl(var(--chart-4))",
            "hsl(var(--chart-5))"
        ];

        const data = customers.map((customer, index) => ({
            name: customer.name,
            value: customer.value,
            color: colors[index] || colors[4]
        }));

        res.json(data);
    } catch (error) {
        console.error("GET CUSTOMER BREAKDOWN ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};

exports.getRecentActivity = async (req, res) => {
    try {
        // Get recent containers (both IN and OUT)
        const [recentIn] = await db.query(
            `SELECT 
        c.id,
        c.container_no,
        c.size,
        c.receive_date as activity_time,
        cust.name as customer,
        'in' as type,
        CASE 
          WHEN c.receive_date < DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 'overstayed'
          ELSE 'normal'
        END as status
       FROM containers c
       JOIN customers cust ON c.customer_id = cust.id
       WHERE c.receive_date >= DATE_SUB(NOW(), INTERVAL 1 DAY)
       ORDER BY c.receive_date DESC
       LIMIT 3`
        );

        const [recentOut] = await db.query(
            `SELECT 
        c.id,
        c.container_no,
        c.size,
        c.out_date as activity_time,
        cust.name as customer,
        'out' as type,
        'normal' as status
       FROM containers c
       JOIN customers cust ON c.customer_id = cust.id
       WHERE c.out_date >= DATE_SUB(NOW(), INTERVAL 1 DAY)
       ORDER BY c.out_date DESC
       LIMIT 3`
        );

        // Combine and sort by time
        const combined = [...recentIn, ...recentOut]
            .sort((a, b) => new Date(b.activity_time) - new Date(a.activity_time))
            .slice(0, 5)
            .map(item => ({
                id: item.id.toString(),
                containerNo: item.container_no,
                customer: item.customer,
                size: item.size,
                type: item.type,
                time: new Date(item.activity_time).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                }),
                status: item.status
            }));

        res.json(combined);
    } catch (error) {
        console.error("GET RECENT ACTIVITY ERROR:", error);
        res.status(500).json({ message: "Server error" });
    }
};
