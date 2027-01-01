import { createRouter, createWebHashHistory } from 'vue-router'
import TodayView from '../views/TodayView.vue'
import ReadView from '../views/ReadView.vue'
import JourneyView from '../views/JourneyView.vue'
import { readingsOn } from '../data/reading-plan.js'
import { signInWithLink } from '../services/admin.js'

// Hash addresses, because the web host serves plain files and would not find /journey after a refresh
const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.path !== from.path) return { top: 0 }
  },
  routes: [
    { path: '/', name: 'today', component: TodayView },
    {
      path: '/read/:day/:index(\\d+)',
      name: 'read',
      component: ReadView,
      props: ({ params }) => ({ day: params.day, index: Number(params.index) }),
    },
    { path: '/journey', name: 'journey', component: JourneyView },
    { path: '/admin', name: 'admin', component: () => import('../views/AdminView.vue') },
    {
      // The link in a sign-in email
      path: '/:session(access_token=.*)',
      component: {},
      beforeEnter: ({ params }) => {
        signInWithLink(params.session).catch(() => {}) // the page then asks for another way in
        return { name: 'admin', replace: true }
      },
    },
    {
      path: '/components',
      name: 'components',
      component: () => import('../views/ComponentsPage.vue'),
      meta: { fullPage: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

// A link to a reading that is not in the plan goes to Today
router.beforeEach(({ name, params }) => {
  if (name === 'read' && !readingsOn(params.day)[params.index]) return { name: 'today' }
})

export default router
