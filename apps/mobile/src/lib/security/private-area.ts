/** Home switches modules in place. Detail screens and deep links use the route instead. */
export function privateArea(path: string, homeView: string) {
	const area = path === "/" ? homeView : path.split("/")[1];
	return area === "health" || area === "finance" ? area : null;
}
