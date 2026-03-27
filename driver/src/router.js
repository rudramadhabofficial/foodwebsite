export class Router {
  constructor(routes) {
    this.routes = routes;
    this.root = document.getElementById('app');
    window.addEventListener('hashchange', () => this.handleRoute());
  }

  init() {
    this.handleRoute();
  }

  async handleRoute() {
    const hash = window.location.hash || '#/';
    const path = hash.split('?')[0];
    
    let match = this.routes.find(r => {
      const routeParts = r.path.split('/');
      const pathParts = path.split('/');
      if (routeParts.length !== pathParts.length) return false;
      return routeParts.every((part, i) => part.startsWith(':') || part === pathParts[i]);
    }) || this.routes[0];

    if (match) {
      this.root.innerHTML = ''; 
      await match.render(this.root);
    }
  }

  static navigate(path) {
    window.location.hash = path;
  }
}
