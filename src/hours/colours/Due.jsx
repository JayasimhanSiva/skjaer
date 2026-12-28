import { useEffect, useState } from 'react'
import { deliveryDate, formatDelivery } from '../../lib/delivery.js'

/** The day it would arrive. The server cannot know the visitor's day, so the HTML says it without a date until the page is awake. */
export function Due() {
  const [day, setDay] = useState('in two working days')
  useEffect(() => setDay('on ' + formatDelivery(deliveryDate())), [])
  return day
}
