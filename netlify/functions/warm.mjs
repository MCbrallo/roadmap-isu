// Keeps the SSR function warm so the iPoster iframe does not pay the ~4s cold
// start in front of a judge. Scheduled functions only run on published deploys.
export default async () => {
    await Promise.allSettled([
        fetch('https://roadmap-project-iac2026.netlify.app/?embed=1'),
        fetch('https://roadmap-project-iac2026.netlify.app/analytics'),
    ]);
    return new Response('warm');
};

export const config = { schedule: '*/5 * * * *' };
