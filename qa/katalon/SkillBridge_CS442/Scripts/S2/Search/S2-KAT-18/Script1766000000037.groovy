import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-18 - Clear search restores the full list
// Technique: EP valid | Data: type 'python' then click 'Clear search'
// Expected: Full result count shown again
try {
	SB.open('/skills')
	SB.type(SB.SEARCH, 'python')
	SB.click('button[aria-label="Clear search"]')
	SB.expectText('main', SB.apiTotal('/skills') + ' results')
} finally {
	SB.close()
}
