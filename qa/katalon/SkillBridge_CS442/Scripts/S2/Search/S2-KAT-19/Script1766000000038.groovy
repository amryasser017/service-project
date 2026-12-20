import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-19 - Open /skills?q=python directly
// Technique: EP valid (deep link) | Data: /skills?q=python
// Expected: Search box pre-filled with 'python'; filtered results
try {
	SB.open('/skills?q=python')
	SB.expectValue(SB.SEARCH, 'python')
	SB.expectText('main', SB.apiTotal('/skills?q=python') + ' results')
} finally {
	SB.close()
}
