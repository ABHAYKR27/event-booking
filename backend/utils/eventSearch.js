function readPrice(value) {
    if (value === undefined || value === "") return undefined;

    if (typeof value !== "string" || value.trim() === "") {
        throw new Error("Enter a valid price.");
    }

    const price = Number(value);
    if (!Number.isFinite(price) || price < 0) {
        throw new Error("Price must be zero or more.");
    }

    return price;
}

function readDay(value) {
    if (value === undefined || value === "") return undefined;

    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new Error("Use YYYY-MM-DD for dates.");
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new Error("Enter a valid calendar date.");
    }

    return date;
}

function buildEventFilter(query) {
    const filter = { starts: { $gt: new Date() } };

    for (const field of ["name", "venue", "category"]) {
        const value = query[field];
        if (value === undefined || value === "") continue;
        if (typeof value !== "string") throw new Error(`Invalid ${field}.`);

        // Treat punctuation in the search box as ordinary text.
        const text = value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (text) filter[field] = { $regex: text, $options: "i" };
    }

    const min = readPrice(query.min);
    const max = readPrice(query.max);

    if (min !== undefined && max !== undefined && min > max) {
        throw new Error("Minimum price cannot exceed maximum price.");
    }

    if (min !== undefined || max !== undefined) {
        filter.price = {};
        if (min !== undefined) filter.price.$gte = min;
        if (max !== undefined) filter.price.$lte = max;
    }

    const from = readDay(query.from);
    const to = readDay(query.to);

    if (from && to && from > to) {
        throw new Error("Start date cannot be after end date.");
    }

    if (from) filter.starts.$gte = from;

    if (to) {
        to.setUTCDate(to.getUTCDate() + 1);
        filter.starts.$lt = to;
    }

    return filter;
}

module.exports = buildEventFilter;