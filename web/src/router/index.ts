import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'home', component: () => import('@/views/Home.vue') },
  { path: '/theater/:id', name: 'theater-scene', component: () => import('@/views/TheaterScene.vue') },
  { path: '/showroom', name: 'showroom', component: () => import('@/views/Showroom.vue') },
  { path: '/theater', redirect: '/' },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

export default createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})
