import { CheckIcon } from '@heroicons/react/20/solid'
import { SUBSCRIPTION_PLANS } from '@/lib/utils/constants'

const tiers = [
  {
    name: SUBSCRIPTION_PLANS.basic.name,
    id: 'tier-basic',
    href: '#',
    priceMonthly: `$${SUBSCRIPTION_PLANS.basic.price}`,
    description: 'Perfect for company officers managing station-level documentation needs.',
    features: SUBSCRIPTION_PLANS.basic.features,
    mostPopular: false,
  },
  {
    name: SUBSCRIPTION_PLANS.professional.name,
    id: 'tier-professional', 
    href: '#',
    priceMonthly: `$${SUBSCRIPTION_PLANS.professional.price}`,
    description: 'Ideal for battalion chiefs overseeing multiple stations and operations.',
    features: SUBSCRIPTION_PLANS.professional.features,
    mostPopular: true,
  },
  {
    name: SUBSCRIPTION_PLANS.enterprise.name,
    id: 'tier-enterprise',
    href: '#',
    priceMonthly: `$${SUBSCRIPTION_PLANS.enterprise.price}`,
    description: 'For command staff requiring maximum capacity and department-wide customization.',
    features: SUBSCRIPTION_PLANS.enterprise.features,
    mostPopular: false,
  },
]

function classNames(...classes: string[]) {
  return classes.filter(Boolean).join(' ')
}

export default function PricingSection() {
  return (
    <div className="bg-white py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-base/7 font-semibold text-primary">Pricing</h2>
          <p className="mt-2 text-5xl font-semibold tracking-tight text-balance text-secondary-900 sm:text-6xl">
            Plans built for fire departments
          </p>
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-center text-lg font-medium text-pretty text-secondary-600 sm:text-xl/8">
          Choose a plan that scales with your department. Generate professional fire service documents with AI-powered efficiency.
        </p>
        
        {/* Free Trial Banner */}
        <div className="mx-auto mt-8 max-w-md rounded-lg bg-primary-50 p-4 text-center">
          <p className="text-sm font-medium text-secondary-900">
            🔥 Start with a <span className="font-semibold text-primary">14-day free trial</span> - Generate up to 3 documents at no cost
          </p>
        </div>

        <div className="isolate mx-auto mt-16 grid max-w-md grid-cols-1 gap-y-8 sm:mt-20 lg:mx-0 lg:max-w-none lg:grid-cols-3">
          {tiers.map((tier, tierIdx) => (
            <div
              key={tier.id}
              className={classNames(
                tier.mostPopular ? 'lg:z-10 lg:rounded-b-none' : 'lg:mt-8',
                tierIdx === 0 ? '-mr-px lg:rounded-r-none' : '',
                tierIdx === tiers.length - 1 ? '-ml-px lg:rounded-l-none' : '',
                'flex flex-col justify-between rounded-3xl bg-white p-8 inset-ring inset-ring-gray-200 xl:p-10',
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-x-4">
                  <h3
                    id={tier.id}
                    className={classNames(
                      tier.mostPopular ? 'text-primary' : 'text-secondary-900',
                      'text-lg/8 font-semibold',
                    )}
                  >
                    {tier.name}
                  </h3>
                  {tier.mostPopular ? (
                    <p className="rounded-full bg-primary/10 px-2.5 py-1 text-xs/5 font-semibold text-primary">
                      Most popular
                    </p>
                  ) : null}
                </div>
                <p className="mt-4 text-sm/6 text-secondary-600">{tier.description}</p>
                <p className="mt-6 flex items-baseline gap-x-1">
                  <span className="text-4xl font-semibold tracking-tight text-secondary-900">{tier.priceMonthly}</span>
                  <span className="text-sm/6 font-semibold text-secondary-600">/month</span>
                </p>
                <ul role="list" className="mt-8 space-y-3 text-sm/6 text-secondary-600">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex gap-x-3">
                      <CheckIcon aria-hidden="true" className="h-6 w-5 flex-none text-primary" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href={tier.href}
                aria-describedby={tier.id}
                className={classNames(
                  tier.mostPopular
                    ? 'bg-primary text-white shadow-xs hover:bg-primary-600'
                    : 'text-primary inset-ring inset-ring-primary-200 hover:inset-ring-primary-300',
                  'mt-8 block rounded-md px-3 py-2 text-center text-sm/6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                )}
              >
                Get started
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}