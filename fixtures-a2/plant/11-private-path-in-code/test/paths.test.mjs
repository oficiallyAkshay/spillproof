// FAKE: marker with no reason, and a marker naming a different rule; neither may allow the path.
export const X = '/Users/zed.person/a'; // spillproof-allow private-path
export const Y = '/Users/zed.person/b'; // spillproof-allow hostname: names the wrong rule for this line
