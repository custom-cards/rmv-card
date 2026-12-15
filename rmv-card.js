class RmvCard extends HTMLElement {
  sec2time(timeInSeconds) {
    var pad = function (num, size) { return ('000' + num).slice(size * -1); },
      time = parseFloat(timeInSeconds).toFixed(3),
      hours = Math.floor(time / 60 / 60),
      minutes = Math.floor(time / 60) % 60;

    return pad(hours, 2) + ':' + pad(minutes, 2);
  }

  set hass(hass) {
    const entityId = this.config.entity
    const state = hass.states[entityId]

    if (this.config.friendly_name) {
      var name = this.config.friendly_name
    }
    else {
      var name = state?.attributes['friendly_name'] ?? entityId
    }

    if (!this.content) {
      const card = document.createElement('ha-card')
      if (!this.config.hide_title) { card.header = name }
      this.content = document.createElement('div')
      const style = document.createElement('style')
      style.textContent = `
      table {
        width: 100%;
        padding: 6px 14px;
      }
      td {
        padding: 3px 0px;
      }
      td.shrink {
        white-space:nowrap;
      }
      td.expand {
        width: 99%
      }
      span.line {
        font-weight: bold;
        font-size:0.9em;
        padding:3px 8px 2px 8px;
        color: #fff;
        background-color: #888;
        margin-right:0.7em;
      }
      span.S {
        background-color: #009252;
      }
      span.U-Bahn {
        background-color: #0067ad;
      }
      span.Tram {
        background-color: #eb6810;
      }
      span.Bus {
        background-color: #a3047a;
      }
      span.Bahn {
        background-color: #000000;
      }
      .error-container {
        display: flex;
        align-items: center;
        padding: 12px;
        gap: 12px;
        border-radius: 8px;
        background-color: var(--error-color);
        color: var(--text-primary-color);
        font-weight: 500;
        margin: 8px;
      }
      ha-icon {
        --mdc-icon-size: 24px;
        flex-shrink: 0;
      }
      .error-message {
        font-size: 0.9em;
      }
      `
      card.appendChild(style)
      card.appendChild(this.content)
      this.appendChild(card)
    }

    // While the RMV API is unreachable the entity exists but has no departure
    // attributes; rendering it would throw and break the card.
    if (typeof state !== 'undefined' && !state.attributes['departure_time']) {
      this.content.innerHTML = `<p style="padding: 0 16px 16px;">No departures (${state.state})</p>`
      return
    }

    var tablehtml = ''

    if (typeof state !== 'undefined') {
      tablehtml += `
    <table>
    `

      const next = {
        'line': state.attributes['line'],
        'product': state.attributes['product'],
        'destination': state.attributes['destination'],
        'departure_time': state.attributes['departure_time'],
        'minutes': state.attributes['minutes'],
        'direction': state.attributes['direction']
      }
      const journeys = [next].concat(state.attributes['next_departures'] || [])

      for (const journey of journeys) {
        var destination = journey['destination']
        if (typeof journey['destination'] === 'undefined') {
          destination = journey['direction']
        }
        const linename = journey['line']
        const product = journey['product']

        const jtime = new Date(journey['departure_time'] + 'Z')
        if (isNaN(jtime)) { continue }
        const time = jtime.toISOString().substr(11, 5)
        const departureIn = this.config.convert_minutes ? this.sec2time(parseInt(journey['minutes']) * 60) : parseInt(journey['minutes'])

        tablehtml += `
          <tr>
            <td class="shrink" style="text-align:center;"><span class="line ${product} ${linename}">${linename}</span></td>
            <td class="expand">${destination}</td>
        `
        tablehtml += `          <td class="shrink" style="text-align:right;">`

        if (!this.config.hide_minutes) { tablehtml += `${departureIn}` }
        if (this.config.show_time) { tablehtml += ` <small>(${time})</small>` }

        tablehtml += `</td>`
        tablehtml += `        </tr>`
      }
      tablehtml += `
    </table>
    `
    }
    else {
      tablehtml += `
        <div class="error-container">
          <ha-icon icon="mdi:alert-circle"></ha-icon>
          <span class="error-message">Error: Couldn't get state of entity <i>${entityId}</i>.<br/>Please check your RMV integration.</span>
        </div>
      `
    }

    this.content.innerHTML = tablehtml
  }

  setConfig(config) {
    if (!config.entity) {
      throw new Error('You need to define an entity')
    }
    this.config = config
  }

  getCardSize() {
    return 1
  }
}

customElements.define('rmv-card', RmvCard)
