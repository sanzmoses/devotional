import { defineStore } from 'pinia'
import plansConfig from '../data/plans.json'

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// Readings are kept per year and month, because each year of a plan can differ
const monthKey = (date) => `${date.getFullYear()}-${MONTH_NAMES[date.getMonth()]}`

// A plan can have its own folder per year; other years use its default folder
const planDirectory = (plan, date) => plan.years?.[date.getFullYear()] ?? plan.directory

export const useReadingStore = defineStore('reading', {
  state: () => ({
    currentDate: new Date(),
    currentPlan: plansConfig.plans.find(p => p.isDefault) || plansConfig.plans[0],
    availablePlans: plansConfig.plans,
    readings: {},
    loadedMonths: new Set()
  }),

  getters: {
    /**
     * Get the current month's readings data
     */
    currentMonthData: (state) => {
      return state.readings[monthKey(state.currentDate)] || null
    },

    /**
     * Get the current day's readings
     */
    currentDayReadings: (state) => {
      const day = state.currentDate.getDate()
      const monthData = state.readings[monthKey(state.currentDate)]
      
      if (!monthData || !monthData.days) {
        return null
      }

      const dayData = monthData.days.find(d => d.day === day)
      if (!dayData || !dayData.readings || dayData.readings.length === 0) {
        return null
      }

      return dayData.readings
    },

    /**
     * Get the current month name
     */
    currentMonth: (state) => {
      return MONTH_NAMES[state.currentDate.getMonth()]
    },

    /**
     * Get the current day number
     */
    currentDay: (state) => {
      return state.currentDate.getDate()
    },

    /**
     * Check if the current day is Sunday
     */
    isSunday: (state) => {
      return state.currentDate.getDay() === 0
    }
  },

  actions: {
    /**
     * Load the reading data for the month that contains the given date
     */
    async loadMonth(date) {
      const key = monthKey(date)
      const directory = planDirectory(this.currentPlan, date)
      const monthName = MONTH_NAMES[date.getMonth()]

      if (this.loadedMonths.has(key)) {
        return
      }

      try {
        const module = await import(`../data/${directory}/${monthName}.json`)
        this.readings[key] = module.default
        this.loadedMonths.add(key)
      } catch (error) {
        console.error(`Failed to load ${monthName} data:`, error)
      }
    },

    /**
     * Set the current reading plan
     */
    async setPlan(planId) {
      const plan = this.availablePlans.find(p => p.id === planId)
      if (plan) {
        this.currentPlan = plan
        this.readings = {}
        this.loadedMonths.clear()
        
        // Load current month data
        await this.loadMonth(this.currentDate)
      }
    },

    /**
     * Set the current date
     */
    async setDate(date) {
      const newDate = new Date(date)
      
      // Load the month data if not already loaded
      await this.loadMonth(newDate)
      
      this.currentDate = newDate
    },

    /**
     * Move to the next reading day
     */
    async nextDay() {
      const nextDate = new Date(this.currentDate)
      nextDate.setDate(nextDate.getDate() + 1)
      
      // Load next month data if needed
      await this.loadMonth(nextDate)
      
      const nextMonthData = this.readings[monthKey(nextDate)]
      if (nextMonthData && nextMonthData.days.some(d => d.day === nextDate.getDate())) {
        this.currentDate = nextDate
      }
    },

    /**
     * Move to the previous reading day
     */
    async previousDay() {
      const prevDate = new Date(this.currentDate)
      prevDate.setDate(prevDate.getDate() - 1)
      
      // Load previous month data if needed
      await this.loadMonth(prevDate)
      
      const prevMonthData = this.readings[monthKey(prevDate)]
      if (prevMonthData && prevMonthData.days.some(d => d.day === prevDate.getDate())) {
        this.currentDate = prevDate
      }
    },

    /**
     * Set the date to today
     */
    async setToday() {
      const today = new Date()
      
      // Load current month data
      await this.loadMonth(today)
      
      const monthData = this.readings[monthKey(today)]
      if (monthData && monthData.days.some(d => d.day === today.getDate())) {
        this.currentDate = today
      } else if (monthData) {
        // If today doesn't have readings, find the closest previous day that does
        const day = monthData.days.reduce((closest, curr) => {
          if (curr.day <= today.getDate() && curr.day > closest.day) {
            return curr
          }
          return closest
        }, { day: 0 })
        
        if (day.day > 0) {
          const validDate = new Date(today)
          validDate.setDate(day.day)
          this.currentDate = validDate
        }
      }
    },

    /**
     * Initialize the store with default plan and current month
     */
    async initialize() {
      await this.loadMonth(this.currentDate)
    }
  }
})