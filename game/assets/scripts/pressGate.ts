/** Per-control guard for bridges that echo a touch as a simulated mouse tap. Coordinates are UI units. */
export function createPressGate() {
    let down = false, lastRelease = -Infinity, lastX = 0, lastY = 0;
    return {
        begin(time: number, x: number, y: number) {
            if (down) return false;
            down = true;
            const delay = time - lastRelease;
            return !(delay >= 0 && delay < 100 && Math.hypot(x - lastX, y - lastY) < 8);
        },
        release(time: number, x: number, y: number) {
            down = false; lastRelease = time; lastX = x; lastY = y;
        }
    };
}
