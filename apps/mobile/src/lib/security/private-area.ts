/** Home switches modules in place. Detail screens and deep links use the route instead. */
export function privateArea(path: string, homeView: string) {
	const module = path === "/" ? homeView : path.split("/")[1];
	return module === "health" || module === "finance" ? module : null;
}
