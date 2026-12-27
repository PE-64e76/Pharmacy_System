// Business days follow the process timezone (Africa/Cairo unless TZ is set, see config.service),
// so daylight saving time is handled by the runtime instead of a fixed offset.
export const toLocalDayRange = (dateString: string): { start: Date; end: Date; } => {
    const [year, month, day] = dateString.split("-").map(Number) as [number, number, number];
    // `end` is the first instant of the next day: compare with $lt.
    return { start: new Date(year, month - 1, day), end: new Date(year, month - 1, day + 1) };
};

export const formatLocalDate = (date: Date): string => {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
};
